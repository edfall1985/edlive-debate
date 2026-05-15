import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { RowDataPacket } from 'mysql2/promise';

interface VoteRow extends RowDataPacket {
  id: number;
  debate_id: number;
  choice: string;
  category: string;
}

interface VoteSummaryRow extends RowDataPacket {
  debate_id: number;
  pro_votes: number;
  kontra_votes: number;
  total_votes: number;
  logical_pro: number;
  logical_kontra: number;
  emotional_pro: number;
  emotional_kontra: number;
  convincing_pro: number;
  convincing_kontra: number;
  data_pro: number;
  data_kontra: number;
}

// GET /api/voting?debate_id=xxx - Get vote summary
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

    const summary = await query<VoteSummaryRow[]>(
      `SELECT 
        debate_id,
        SUM(CASE WHEN choice = 'pro' THEN 1 ELSE 0 END) as pro_votes,
        SUM(CASE WHEN choice = 'kontra' THEN 1 ELSE 0 END) as kontra_votes,
        COUNT(*) as total_votes,
        SUM(CASE WHEN category = 'logical' AND choice = 'pro' THEN 1 ELSE 0 END) as logical_pro,
        SUM(CASE WHEN category = 'logical' AND choice = 'kontra' THEN 1 ELSE 0 END) as logical_kontra,
        SUM(CASE WHEN category = 'emotional' AND choice = 'pro' THEN 1 ELSE 0 END) as emotional_pro,
        SUM(CASE WHEN category = 'emotional' AND choice = 'kontra' THEN 1 ELSE 0 END) as emotional_kontra,
        SUM(CASE WHEN category = 'convincing' AND choice = 'pro' THEN 1 ELSE 0 END) as convincing_pro,
        SUM(CASE WHEN category = 'convincing' AND choice = 'kontra' THEN 1 ELSE 0 END) as convincing_kontra,
        SUM(CASE WHEN category = 'data' AND choice = 'pro' THEN 1 ELSE 0 END) as data_pro,
        SUM(CASE WHEN category = 'data' AND choice = 'kontra' THEN 1 ELSE 0 END) as data_kontra
      FROM votes 
      WHERE debate_id = ? 
      GROUP BY debate_id`,
      [parseInt(debate_id)]
    );

    return NextResponse.json({
      success: true,
      data: summary.length > 0 ? {
        ...summary[0],
        pro_pct: summary[0].total_votes > 0 
          ? Math.round((summary[0].pro_votes / summary[0].total_votes) * 100) 
          : 0,
        kontra_pct: summary[0].total_votes > 0 
          ? Math.round((summary[0].kontra_votes / summary[0].total_votes) * 100) 
          : 0
      } : { pro_votes: 0, kontra_votes: 0, total_votes: 0, pro_pct: 0, kontra_pct: 0 }
    });
  } catch (error) {
    console.error('[Voting] Get error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch votes' },
      { status: 500 }
    );
  }
}

// POST /api/voting - Submit vote
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { debate_id, choice, category = 'main', user_id, ip_address } = body;

    if (!debate_id || !choice) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    if (!['pro', 'kontra'].includes(choice)) {
      return NextResponse.json(
        { success: false, error: 'Invalid choice' },
        { status: 400 }
      );
    }

    const result = await execute(
      'INSERT INTO votes (debate_id, user_id, choice, category, ip_address) VALUES (?, ?, ?, ?, ?)',
      [debate_id, user_id || null, choice, category, ip_address || null]
    );

    // Get updated summary
    const summary = await query<VoteSummaryRow[]>(
      `SELECT 
        debate_id,
        SUM(CASE WHEN choice = 'pro' THEN 1 ELSE 0 END) as pro_votes,
        SUM(CASE WHEN choice = 'kontra' THEN 1 ELSE 0 END) as kontra_votes,
        COUNT(*) as total_votes
      FROM votes WHERE debate_id = ? GROUP BY debate_id`,
      [debate_id]
    );

    return NextResponse.json({
      success: true,
      data: { id: result.insertId, debate_id, choice, category },
      vote_summary: summary.length > 0 ? summary[0] : null
    }, { status: 201 });
  } catch (error) {
    console.error('[Voting] Create error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to submit vote' },
      { status: 500 }
    );
  }
}