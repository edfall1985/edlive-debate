import { NextRequest, NextResponse } from 'next/server';
import { verifySSOToken, syncSSOUser, generateToken, setAuthCookie, loginLocalUser, registerLocalUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mode, token, email, password, username } = body;

    // SSO Login (from digtri.com)
    if (mode === 'sso' && token) {
      const ssoResult = await verifySSOToken(token);
      
      if (!ssoResult.success || !ssoResult.user) {
        return NextResponse.json(
          { success: false, error: ssoResult.error || 'SSO verification failed' },
          { status: 401 }
        );
      }

      // Sync user from SSO
      const user = await syncSSOUser(ssoResult.user);
      const jwtToken = generateToken(user);

      const response = NextResponse.json({
        success: true,
        data: {
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            avatar: user.avatar
          }
        }
      });

      setAuthCookie(response, jwtToken);
      return response;
    }

    // Local Login
    if (mode === 'local' && email && password) {
      const result = await loginLocalUser(email, password);
      
      if (!result.success || !result.user) {
        return NextResponse.json(
          { success: false, error: result.error || 'Login failed' },
          { status: 401 }
        );
      }

      const jwtToken = generateToken(result.user);
      
      const response = NextResponse.json({
        success: true,
        data: {
          user: {
            id: result.user.id,
            username: result.user.username,
            email: result.user.email,
            role: result.user.role,
            avatar: result.user.avatar
          }
        }
      });

      setAuthCookie(response, jwtToken);
      return response;
    }

    // Local Register
    if (mode === 'register' && username && email && password) {
      const result = await registerLocalUser(username, email, password);
      
      if (!result.success || !result.user) {
        return NextResponse.json(
          { success: false, error: result.error || 'Registration failed' },
          { status: 400 }
        );
      }

      const jwtToken = generateToken(result.user);
      
      const response = NextResponse.json({
        success: true,
        data: {
          user: {
            id: result.user.id,
            username: result.user.username,
            email: result.user.email,
            role: result.user.role,
            avatar: result.user.avatar
          }
        }
      });

      setAuthCookie(response, jwtToken);
      return response;
    }

    return NextResponse.json(
      { success: false, error: 'Invalid request' },
      { status: 400 }
    );
  } catch (error) {
    console.error('[Auth] Login error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}