import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';
import { RowDataPacket } from 'mysql2/promise';

interface TimerRow extends RowDataPacket {
  id: number;
  debate_id: number;
  seconds_remaining: number;
  total_seconds: number;
  is_paused: number;
}

// GET /api/timer?debate_id=xxx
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

    const timers = await query<TimerRow[]>(
      'SELECT * FROM timers WHERE debate_id = ?',
      [parseInt(debate_id)]
    );

    if (timers.length === 0) {
      return NextResponse.json({
        success: true,
        data: { seconds_remaining: 300, total_seconds: 300, is_paused: true }
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        ...timers[0],
        is_paused: Boolean(timers[0].is_paused)
      }
    });
  } catch (error) {
    console.error('[Timer] Get error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch timer' },
      { status: 500 }
    );
  }
}

// POST /api/timer - Control timer
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { debate_id, action, seconds } = body;

    if (!debate_id || !action) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    switch (action) {
      case 'start':
        await execute(
          'UPDATE timers SET is_paused = 0, updated_at = NOW() WHERE debate_id = ?',
          [debate_id]
        );
        break;

      case 'pause':
        await execute(
          'UPDATE timers SET is_paused = 1, updated_at = NOW() WHERE debate_id = ?',
          [debate_id]
        );
        break;

      case 'reset':
        await execute(
          'UPDATE timers SET seconds_remaining = ?, is_paused = 1, updated_at = NOW() WHERE debate_id = ?',
          [seconds || 300, debate_id]
        );
        break;

      case 'tick':
        const timers = await query<TimerRow[]>(
          'SELECT seconds_remaining FROM timers WHERE debate_id = ? AND is_paused = 0',
          [debate_id]
        );
        
        if (timers.length > 0 && timers[0].seconds_remaining > 0) {
          await execute(
            'UPDATE timers SET seconds_remaining = seconds_remaining - 1, updated_at = NOW() WHERE debate_id = ?',
            [debate_id]
          );
        }
        break;

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        );
    }

    const updatedTimers = await query<TimerRow[]>(
      'SELECT * FROM timers WHERE debate_id = ?',
      [debate_id]
    );

    return NextResponse.json({
      success: true,
      data: updatedTimers.length > 0 ? {
        ...updatedTimers[0],
        is_paused: Boolean(updatedTimers[0].is_paused)
      } : null
    });
  } catch (error) {
    console.error('[Timer] Control error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to control timer' },
      { status: 500 }
    );
  }
}