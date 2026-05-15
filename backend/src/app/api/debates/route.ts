import { NextRequest, NextResponse } from 'next/server';
import { query, execute, getPool } from '@/lib/db';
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

interface VoteSummaryRow extends RowDataPacket {
  debate_id: number;
  pro_votes: number;
  kontra_votes: number;
  total_votes: number;
}

// GET /api/debates - List debates
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '10');
    const page = parseInt(searchParams.get('page') || '1');

    let sql = 'SELECT * FROM debates';
    const params: unknown[] = [];

    if (status) {
      sql += ' WHERE status = ?';
      params.push(status);
    }

    sql += ' ORDER BY scheduled_at DESC LIMIT ? OFFSET ?';
    params.push(limit, (page - 1) * limit);

    const debates = await query<DebateRow[]>(sql, params);

    // Get count
    const countSql = status 
      ? 'SELECT COUNT(*) as total FROM debates WHERE status = ?'
      : 'SELECT COUNT(*) as total FROM debates';
    const countParams = status ? [status] : [];
    const [countResult] = await query<RowDataPacket[]>(countSql, countParams);
    const total = countResult.total || 0;

    // Get speakers for each debate
    for (const debate of debates) {
      const speakers = await query<SpeakerRow[]>(
        'SELECT * FROM speakers WHERE debate_id = ? ORDER BY display_order',
        [debate.id]
      );
      (debate as Record<string, unknown>).speakers = speakers;
    }

    return NextResponse.json({
      success: true,
      data: debates,
      total,
      page,
      limit,
      has_more: total > page * limit
    });
  } catch (error) {
    console.error('[Debates] List error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch debates' },
      { status: 500 }
    );
  }
}

// POST /api/debates - Create debate
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, mosi, scheduled_at, speakers, created_by } = body;

    if (!title || !mosi || !scheduled_at) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Insert debate
    const result = await execute(
      'INSERT INTO debates (title, mosi, status, session, phase, scheduled_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [title, mosi, 'scheduled', 'viewer', 'opening', scheduled_at, created_by || null]
    );

    const debateId = result.insertId;

    // Insert speakers if provided
    if (speakers && speakers.length > 0) {
      for (let i = 0; i < speakers.length; i++) {
        const speaker = speakers[i];
        await execute(
          'INSERT INTO speakers (debate_id, name, role, position, avatar, display_order) VALUES (?, ?, ?, ?, ?, ?)',
          [debateId, speaker.name, speaker.role, speaker.position, speaker.name.charAt(0).toUpperCase(), i]
        );
      }
    }

    // Create timer
    await execute(
      'INSERT INTO timers (debate_id, seconds_remaining, total_seconds, is_paused) VALUES (?, ?, ?, ?)',
      [debateId, 300, 300, true]
    );

    // Fetch created debate
    const debates = await query<DebateRow[]>(
      'SELECT * FROM debates WHERE id = ?',
      [debateId]
    );

    return NextResponse.json({
      success: true,
      data: debates[0]
    }, { status: 201 });
  } catch (error) {
    console.error('[Debates] Create error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create debate' },
      { status: 500 }
    );
  }
}