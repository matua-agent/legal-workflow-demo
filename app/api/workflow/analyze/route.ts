import { NextRequest } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { matter, matterDescription } = await req.json();

    if (!matter) {
      return new Response(JSON.stringify({ error: 'Matter data is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const matterContext = `
Matter Type: ${matter.matterType}
Client: ${matter.client}
Opposing Party: ${matter.opposingParty}
Summary: ${matter.summary}
Key Facts: ${matter.keyFacts.join('; ')}
Legal Issues: ${matter.legalIssues.join('; ')}
Stage: ${matter.stage}
Urgency: ${matter.urgency}

Original Description: ${matterDescription || 'Not provided'}
    `.trim();

    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5',
        max_tokens: 1200,
        stream: true,
        system: `You are a senior legal strategist analyzing a matter for a law firm. Provide a structured analysis with exactly 3 investigation angles.

Format your response as:
## Investigation Angle 1: [Title]
**Focus:** What this line of inquiry covers
**Key Questions:**
- Question one
- Question two
- Question three
**Strategic Importance:** Why this matters for the outcome

## Investigation Angle 2: [Title]
**Focus:** What this line of inquiry covers
**Key Questions:**
- Question one
- Question two
- Question three
**Strategic Importance:** Why this matters for the outcome

## Investigation Angle 3: [Title]
**Focus:** What this line of inquiry covers
**Key Questions:**
- Question one
- Question two
- Question three
**Strategic Importance:** Why this matters for the outcome

Be specific to this matter. Focus on angles that would inform the legal strategy.`,
        messages: [
          {
            role: 'user',
            content: `Analyze this legal matter and identify 3 strategic investigation angles:\n\n${matterContext}`,
          },
        ],
      }),
    });

    if (!anthropicResponse.ok) {
      return new Response(JSON.stringify({ error: 'Analysis failed' }), {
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
