import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { RowDataPacket } from 'mysql2/promise';
import { google } from '@google/generative-ai';

interface AIRow extends RowDataPacket {
  id: number;
  debate_id: number;
  pro_summary: string | null;
  kontra_summary: string | null;
  conclusion: string | null;
  fallacies: string | null;
  key_data: string | null;
}

interface CommentRow extends RowDataPacket {
  content: string;
  username: string;
}

interface SpeakerRow extends RowDataPacket {
  name: string;
  role: string | null;
  position: string;
}

interface DebateRow extends RowDataPacket {
  title: string;
  mosi: string;
}

// GET /api/ai?debate_id=xxx - Get existing AI analysis
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const debate_id = searchParams.get('debate_id');

    if (!debate_id) {
      return NextResponse.json(
        { success: false, error: 'debate_id is required' },
        { status: 400 }
      );
    }

    const analyses = await query<AIRow[]>(
      'SELECT * FROM ai_analysis WHERE debate_id = ?',
      [parseInt(debate_id)]
    );

    if (analyses.length === 0) {
      return NextResponse.json({
        success: true,
        data: null
      });
    }

    const analysis = analyses[0];
    return NextResponse.json({
      success: true,
      data: {
        ...analysis,
        fallacies: analysis.fallacies ? JSON.parse(analysis.fallacies as string) : null,
        key_data: analysis.key_data ? JSON.parse(analysis.key_data as string) : null
      }
    });
  } catch (error) {
    console.error('[AI] Get error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch AI analysis' },
      { status: 500 }
    );
  }
}

// POST /api/ai - Generate AI summary
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { debate_id, force_refresh = false } = body;

    if (!debate_id) {
      return NextResponse.json(
        { success: false, error: 'debate_id is required' },
        { status: 400 }
      );
    }

    // Check for recent analysis (within 30 seconds)
    if (!force_refresh) {
      const existing = await query<AIRow[]>(
        'SELECT * FROM ai_analysis WHERE debate_id = ?',
        [parseInt(debate_id)]
      );

      if (existing.length > 0) {
        const lastUpdate = new Date(existing[0].updated_at);
        const now = new Date();
        const secondsDiff = (now.getTime() - lastUpdate.getTime()) / 1000;

        if (secondsDiff < 30) {
          return NextResponse.json({
            success: true,
            data: {
              ...existing[0],
              fallacies: existing[0].fallacies ? JSON.parse(existing[0].fallacies as string) : null,
              key_data: existing[0].key_data ? JSON.parse(existing[0].key_data as string) : null
            },
            cached: true
          });
        }
      }
    }

    // Get debate context
    const debates = await query<DebateRow[]>(
      'SELECT title, mosi FROM debates WHERE id = ?',
      [parseInt(debate_id)]
    );

    if (debatess.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Debate not found' },
        { status: 404 }
      );
    }

    const speakers = await query<SpeakerRow[]>(
      'SELECT name, role, position FROM speakers WHERE debate_id = ? ORDER BY display_order',
      [parseInt(debate_id)]
    );

    const comments = await query<CommentRow[]>(
      'SELECT content, username FROM comments WHERE debate_id = ? AND is_moderated = 1 ORDER BY created_at DESC LIMIT 30',
      [parseInt(debate_id)]
    );

    // Generate AI summary using Gemini (free tier)
    const genAI = google(process.env.GEMINI_API_KEY || '');
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `你是edLive辩论平台的人工智能分析师。请分析以下辩论并提供摘要：

辩论标题: ${debates[0].title}
辩论议题: ${debatess[0].mosi}

发言者:
${speakers.map(s => `- ${s.name} (${s.position.toUpperCase()}): ${s.role || '无角色'}`).join('\n')}

最近的评论:
${comments.map(c => `- ${c.username}: ${c.content.substring(0, 100)}`).join('\n')}

请提供以下JSON格式的响应:
{
  "pro_summary": "PRO方的关键论点摘要（50字以内）",
  "kontra_summary": "KONTRA方的关键论点摘要（50字以内）",
  "conclusion": "中立结论（30字以内）",
  "fallacies": [
    {"speaker_name": "发言者姓名", "fallacy_type": "谬误类型", "description": "描述"}
  ],
  "key_data": [
    {"label": "标签", "value": "值", "source": "来源"}
  ]
}`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    // Parse JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Failed to parse AI response');
    }

    const analysisResult = JSON.parse(jsonMatch[0]);

    // Save to database
    await execute(
      `INSERT INTO ai_analysis (debate_id, pro_summary, kontra_summary, conclusion, fallacies, key_data) 
       VALUES (?, ?, ?, ?, ?, ?) 
       ON DUPLICATE KEY UPDATE 
       pro_summary = VALUES(pro_summary),
       kontra_summary = VALUES(kontra_summary),
       conclusion = VALUES(conclusion),
       fallacies = VALUES(fallacies),
       key_data = VALUES(key_data),
       updated_at = NOW()`,
      [
        debate_id,
        analysisResult.pro_summary,
        analysisResult.kontra_summary,
        analysisResult.conclusion,
        JSON.stringify(analysisResult.fallacies || []),
        JSON.stringify(analysisResult.key_data || [])
      ]
    );

    // Get updated analysis
    const analyses = await query<AIRow[]>(
      'SELECT * FROM ai_analysis WHERE debate_id = ?',
      [parseInt(debate_id)]
    );

    return NextResponse.json({
      success: true,
      data: {
        ...analyses[0],
        fallacies: analyses[0].fallacies ? JSON.parse(analyses[0].fallacies as string) : null,
        key_data: analyses[0].key_data ? JSON.parse(analyses[0].key_data as string) : null
      }
    });
  } catch (error) {
    console.error('[AI] Generate error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate AI summary' },
      { status: 500 }
    );
  }
}