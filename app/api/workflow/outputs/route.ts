import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { matter, analysis, outputType } = await req.json();

    if (!matter || !outputType) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const systemPrompts: Record<string, string> = {
      clientUpdate: `You are a lawyer writing a professional client status update. Write in first-person plural ("we"). Be clear, reassuring, and avoid legal jargon where possible. Cover: current status, recent activity, next steps, and any actions needed from the client. Keep it to 150-200 words. Professional but approachable tone.`,

      billingNarrative: `You are a legal billing specialist writing a billing narrative for law firm time entries. Be precise and specific about legal activities. Use active voice and legal billing conventions. Structure as specific billable activities: "Reviewed [specific document]; drafted [specific deliverable]; conferred with [party] regarding [issue]." 100-150 words. This will appear on a client invoice.`,

      riskAssessment: `You are a senior partner conducting a matter risk assessment. Identify: (1) 3 key legal risks with likelihood rating (high/medium/low), (2) 2 strategic vulnerabilities, (3) overall matter risk level (1-10) with brief rationale. Be direct and analytical. This is for internal partner review only.`,
    };

    const prompts: Record<string, string> = {
      clientUpdate: `Write a client status update for this matter:

Matter Type: ${matter.matterType}
Client: ${matter.client}
Opposing Party: ${matter.opposingParty}
Summary: ${matter.summary}
Current Stage: ${matter.stage}
Key Facts: ${matter.keyFacts.join('; ')}
Legal Issues: ${matter.legalIssues.join('; ')}
Next Steps: ${matter.nextSteps.join('; ')}
${analysis ? `\nStrategic Analysis:\n${analysis.substring(0, 400)}...` : ''}`,

      billingNarrative: `Generate a billing narrative for work on this matter:

Matter Type: ${matter.matterType}
Client: ${matter.client}
Stage: ${matter.stage}
Legal Issues: ${matter.legalIssues.join('; ')}
Activities performed: Initial matter intake and assessment, review of matter documents, strategic analysis of ${matter.legalIssues.length} legal issues, identification of investigation angles, client communication preparation.`,

      riskAssessment: `Conduct a risk assessment for this matter:

Matter Type: ${matter.matterType}
Summary: ${matter.summary}
Legal Issues: ${matter.legalIssues.join('; ')}
Stage: ${matter.stage}
Urgency: ${matter.urgency}
${analysis ? `\nInvestigation angles:\n${analysis.substring(0, 600)}` : ''}`,
    };

    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5',
        max_tokens: 600,
        stream: true,
        system: systemPrompts[outputType] || systemPrompts.clientUpdate,
        messages: [
          {
            role: 'user',
            content: prompts[outputType] || prompts.clientUpdate,
          },
        ],
      }),
    });

    if (!anthropicResponse.ok) {
      return new Response(JSON.stringify({ error: 'Generation failed' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          const reader = anthropicResponse.body!.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6).trim();
                if (data === '[DONE]') continue;
                try {
                  const event = JSON.parse(data);
                  if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
                    controller.enqueue(
                      encoder.encode(`data: ${JSON.stringify({ type: 'delta', content: event.delta.text })}\n\n`)
                    );
                  }
                  if (event.type === 'message_stop') {
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`));
                  }
                } catch {
                  // skip malformed
                }
              }
            }
          }
        } catch (error) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'error', message: String(error) })}\n\n`)
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
