import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const { matterDescription } = await req.json();

    if (!matterDescription || typeof matterDescription !== 'string') {
      return NextResponse.json({ error: 'Matter description is required' }, { status: 400 });
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5',
        max_tokens: 1024,
        system: `You are a legal matter analyst. Extract structured information from a legal matter description.

Respond ONLY with valid JSON in this exact format:
{
  "matterType": "Contract Dispute | Employment | Real Estate | Family Law | Criminal | IP | Corporate | Litigation | Other",
  "client": "Client name or 'Unknown'",
  "opposingParty": "Opposing party name or 'Unknown'",
  "summary": "2-3 sentence objective summary of the matter",
  "keyFacts": ["fact 1", "fact 2", "fact 3"],
  "legalIssues": ["issue 1", "issue 2"],
  "urgency": "high | medium | low",
  "stage": "Initial consultation | Discovery | Pre-trial | Settlement | Trial | Appeal | Post-judgment",
  "nextSteps": ["immediate action 1", "immediate action 2"]
}

Be precise and objective. Extract only what's stated, don't invent facts.`,
        messages: [
          {
            role: 'user',
            content: `Parse this legal matter:\n\n${matterDescription}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to parse matter' }, { status: 500 });
    }

    const data = await response.json();
    const content = data.content[0]?.text || '';

    let jsonStr = content.trim();
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }

    const parsed = JSON.parse(jsonStr);

    return NextResponse.json({ matter: parsed });
  } catch (error) {
    console.error('Parse error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Parse failed' },
      { status: 500 }
    );
  }
}
