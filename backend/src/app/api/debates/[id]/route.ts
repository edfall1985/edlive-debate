import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { RowDataPacket } from 'mysql2/promise';

interface DebateRow extends RowDataPacket {
  id: number;
  title: string;
  mosi: string;
  status: string;
  session: string;
  phase: string;
  scheduled_at: Date;
  started_at: Date | null;
  ended_at: Date | null;
  current_speaker_id: number | null;
  viewer_count: number;
}

interface SpeakerRow extends RowDataPacket {
  id: number;
  debate_id: number;
  name: string;
  role: string | null;
  position: string;
  avatar: string | null;
  is_active: number;
  is_speaking: number;
  logical_score: number;
  display_order: number;
}

interface TimerRow extends RowDataPacket {
  id: number;
  debate_id: number;
  seconds_remaining: number;
  total_seconds: number;
  is_paused: number;
}

interface VoteSummaryRow extends RowDataPacket {
  debate_id: number;
  pro_votes: number;
  kontra_votes: number;
  total_votes: number;
}

interface AIRow extends RowDataPacket {
  id: number;
  debate_id: number;
  pro_summary: string | null;
  kontra_summary: string | null;
  conclusion: string | null;
  fallacies: string | null;
  key_data: string | null;
}

// GET /api/debates/[id] - Get single debate
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const debateId = parseInt(params.id);

    if (isNaN(debateId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid debate ID' },
        { status: 400 }
      );
    }

    // Get debate
    const debates = await query<DebateRow[]>(
      'SELECT * FROM debates WHERE id = ?',
      [debateId]
    );

    if (debates.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Debate not found' },
        { status: 404 }
      );
    }

    const debate = debates[0];

    // Get speakers
    const speakers = await query<SpeakerRow[]>(
      'SELECT * FROM speakers WHERE debate_id = ? ORDER BY display_order',
      [debateId]
    );

    // Get timer
    const timers = await query<TimerRow[]>(
      'SELECT * FROM timers WHERE debate_id = ?',
      [debateId]
    );

    // Get vote summary
    const voteSummaries = await query<VoteSummaryRow[]>(
      `SELECT 
        debate_id,
        SUM(CASE WHEN choice = 'pro' THEN 1 ELSE 0 END) as pro_votes,
        SUM(CASE WHEN choice = 'kontra' THEN 1 ELSE 0 END) as kontra_votes,
        COUNT(*) as total_votes
      FROM votes WHERE debate_id = ? GROUP BY debate_id`,
      [debateId]
    );

    // Get AI analysis
    const aiAnalyses = await query<AIRow[]>(
      'SELECT * FROM ai_analysis WHERE debate_id = ?',
      [debateId]
    );

    // Format response
    const response = {
      ...debate,
      speakers: speakers.map(s => ({
        id: s.id,
        name: s.name,
        role: s.role,
        position: s.position,
        avatar: s.avatar,
        is_active: Boolean(s.is_active),
        is_speaking: Boolean(s.is_speaking),
        logical_score: s.logical_score
      })),
      timer: timers.length > 0 ? {
        ...timers[0],
        is_paused: Boolean(timers[0].is_paused)
      } : null,
      vote_summary: voteSummaries.length > 0 ? voteSummaries[0] : null,
      ai_analysis: aiAnalyses.length > 0 ? {
        ...aiAnalyses[0],
        fallacies: aiAnalyses[0].fallacies ? JSON.parse(aiAnalyses[0].fallacies as string) : null,
        key_data: aiAnalyses[0].key_data ? JSON.parse(aiAnalyses[0].key_data as string) : null
      } : null
    };

    return NextResponse.json({
      success: true,
      data: response
    });
  } catch (error) {
    console.error('[Debates] Get error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch debate' },
      { status: 500 }
    );
  }
}

// PATCH /api/debates/[id] - Update debate
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const debateId = parseInt(params.id);
    const body = await request.json();
    const { status, session, phase, action, current_speaker_id } = body;

    const updates: string[] = [];
    const values: unknown[] = [];

    if (status) {
      updates.push('status = ?');
      values.push(status);
      
      if (status === 'live') {
        updates.push('started_at = NOW()');
      } else if (status === 'ended') {
        updates.push('ended_at = NOW()');
      }
    }

    if (session) {
      updates.push('session = ?');
      values.push(session);
    }

    if (phase) {
      updates.push('phase = ?');
      values.push(phase);
    }

    if (current_speaker_id !== undefined) {
      updates.push('current_speaker_id = ?');
      values.push(current_speaker_id);
    }

    if (action === 'next_phase') {
      const phases = ['opening', 'statement', 'crossfire', 'challenge', 'final', 'voting'];
      const currentDebate = await query<DebateRow[]>(
        'SELECT phase FROM debates WHERE id = ?',
        [debateId]
      );
      
      if (currentDebate.length > 0) {
        const currentPhase = phases.indexOf(currentDebate[0].phase);
        if (currentPhase < phases.length - 1) {
          updates.push('phase = ?');
          values.push(phases[currentPhase + 1]);
        }
      }
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No fields to update' },
        { status: 400 }
      );
    }

    values.push(debateId);
    await query(
      `UPDATE debates SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ?`,
      values
    );

    const debates = await query<DebateRow[]>(
      'SELECT * FROM debates WHERE id = ?',
      [debateId]
    );

    return NextResponse.json({
      success: true,
      data: debates[0]
    });
  } catch (error) {
    console.error('[Debates] Update error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update debate' },
      { status: 500 }
    );
  }
}