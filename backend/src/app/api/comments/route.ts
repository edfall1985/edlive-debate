import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { RowDataPacket } from 'mysql2/promise';

interface CommentRow extends RowDataPacket {
  id: number;
  debate_id: number;
  username: string;
  content: string;
  likes: number;
  is_moderated: number;
  position: string | null;
  created_at: Date;
}

// GET /api/comments?debate_id=xxx&limit=20
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const debate_id = searchParams.get('debate_id');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');

    if (!debate_id) {
      return NextResponse.json(
        { success: false, error: 'debate_id is required' },
        { status: 400 }
      );
    }

    const comments = await query<CommentRow[]>(
      'SELECT * FROM comments WHERE debate_id = ? AND is_moderated = 1 ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [parseInt(debate_id), limit, offset]
    );

    const [countResult] = await query<RowDataPacket[]>(
      'SELECT COUNT(*) as total FROM comments WHERE debate_id = ? AND is_moderated = 1',
      [parseInt(debate_id)]
    );

    return NextResponse.json({
      success: true,
      data: comments.map(c => ({
        ...c,
        is_moderated: Boolean(c.is_moderated)
      })),
      total: countResult.total || 0,
      limit,
      offset
    });
  } catch (error) {
    console.error('[Comments] Get error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch comments' },
      { status: 500 }
    );
  }
}

// POST /api/comments - Submit comment
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { debate_id, username, content, position } = body;

    if (!debate_id || !username || !content) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Simple content filter
    const forbiddenWords = ['hoax', 'fitnah', 'hate', 'violence'];
    const hasForbidden = forbiddenWords.some(word => 
      content.toLowerCase().includes(word)
    );

    const result = await execute(
      'INSERT INTO comments (debate_id, username, content, position, is_moderated) VALUES (?, ?, ?, ?, ?)',
      [debate_id, username, content, position || null, hasForbidden ? 0 : 1]
    );

    const comments = await query<CommentRow[]>(
      'SELECT * FROM comments WHERE id = ?',
      [result.insertId]
    );

    return NextResponse.json({
      success: true,
      data: {
        ...comments[0],
        is_moderated: Boolean(comments[0].is_moderated)
      }
    }, { status: 201 });
  } catch (error) {
    console.error('[Comments] Create error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to submit comment' },
      { status: 500 }
    );
  }
}

// PATCH /api/comments - Like/Moderate comment
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, likes, is_moderated } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Comment ID is required' },
        { status: 400 }
      );
    }

    if (likes !== undefined) {
      await execute('UPDATE comments SET likes = likes + 1 WHERE id = ?', [id]);
    }

    if (is_moderated !== undefined) {
      await execute('UPDATE comments SET is_moderated = ? WHERE id = ?', [is_moderated ? 1 : 0, id]);
    }

    return NextResponse.json({
      success: true,
      message: 'Comment updated'
    });
  } catch (error) {
    console.error('[Comments] Update error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update comment' },
      { status: 500 }
    );
  }
}