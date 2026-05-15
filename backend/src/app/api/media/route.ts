import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { RowDataPacket } from 'mysql2/promise';

interface MediaRow extends RowDataPacket {
  id: number;
  debate_id: number;
  type: string;
  title: string;
  url: string;
  thumbnail_url: string | null;
  description: string | null;
  uploaded_by: string;
  is_visible: number;
}

// GET /api/media?debate_id=xxx - Get media for a debate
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

    const media = await query<MediaRow[]>(
      'SELECT * FROM media WHERE debate_id = ? AND is_visible = 1 ORDER BY created_at DESC',
      [parseInt(debate_id)]
    );

    return NextResponse.json({
      success: true,
      data: media.map(m => ({
        ...m,
        is_visible: Boolean(m.is_visible)
      }))
    });
  } catch (error) {
    console.error('[Media] Get error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch media' },
      { status: 500 }
    );
  }
}

// POST /api/media - Add media
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { debate_id, type, title, url, thumbnail_url, description, uploaded_by } = body;

    if (!debate_id || !type || !title || !url) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const validTypes = ['image', 'video', 'pdf', 'article', 'graph', 'document'];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { success: false, error: 'Invalid media type' },
        { status: 400 }
      );
    }

    const result = await execute(
      'INSERT INTO media (debate_id, type, title, url, thumbnail_url, description, uploaded_by, is_visible) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [debate_id, type, title, url, thumbnail_url || null, description || null, uploaded_by || 'anonymous', true]
    );

    const media = await query<MediaRow[]>(
      'SELECT * FROM media WHERE id = ?',
      [result.insertId]
    );

    return NextResponse.json({
      success: true,
      data: {
        ...media[0],
        is_visible: Boolean(media[0].is_visible)
      }
    }, { status: 201 });
  } catch (error) {
    console.error('[Media] Create error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create media' },
      { status: 500 }
    );
  }
}

// PATCH /api/media - Update media visibility
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, is_visible } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Media ID is required' },
        { status: 400 }
      );
    }

    await execute(
      'UPDATE media SET is_visible = ? WHERE id = ?',
      [is_visible ? 1 : 0, id]
    );

    return NextResponse.json({
      success: true,
      message: 'Media updated'
    });
  } catch (error) {
    console.error('[Media] Update error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update media' },
      { status: 500 }
    );
  }
}

// DELETE /api/media - Delete media
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Media ID is required' },
        { status: 400 }
      );
    }

    await execute('DELETE FROM media WHERE id = ?', [parseInt(id)]);

    return NextResponse.json({
      success: true,
      message: 'Media deleted'
    });
  } catch (error) {
    console.error('[Media] Delete error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete media' },
      { status: 500 }
    );
  }
}