'use client';

import { useState, useEffect, use } from 'react';

interface Speaker {
  id: number;
  name: string;
  role: string;
  position: 'pro' | 'kontra';
  avatar: string;
  is_active: boolean;
  is_speaking: boolean;
  logical_score: number;
}

interface Debate {
  id: number;
  title: string;
  mosi: string;
  status: string;
  session: string;
  phase: string;
  viewer_count: number;
}

interface Timer {
  seconds_remaining: number;
  total_seconds: number;
  is_paused: boolean;
}

interface VoteSummary {
  pro_votes: number;
  kontra_votes: number;
  total_votes: number;
  pro_pct: number;
  kontra_pct: number;
}

interface Media {
  id: number;
  type: string;
  title: string;
  url: string;
}

interface Comment {
  id: number;
  username: string;
  content: string;
  likes: number;
  position: string | null;
  created_at: string;
}

interface AIAnalysis {
  pro_summary: string;
  kontra_summary: string;
  conclusion: string;
  fallacies: { speaker_name: string; fallacy_type: string; description: string }[];
}

export default function Dashboard() {
  const [debate, setDebate] = useState<Debate | null>(null);
  const [speakers, setSpeakers] = useState<Speaker[]>([]);
  const [timer, setTimer] = useState<Timer>({ seconds_remaining: 300, total_seconds: 300, is_paused: true });
  const [votes, setVotes] = useState<VoteSummary>({ pro_votes: 0, kontra_votes: 0, total_votes: 0, pro_pct: 0, kontra_pct: 0 });
  const [media, setMedia] = useState<Media[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [userVote, setUserVote] = useState<'pro' | 'kontra' | null>(null);

  const debateId = 1; // Default to first debate for demo

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchVotes, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      // Fetch debate
      const debateRes = await fetch(`/api/debates/${debateId}`);
      const debateData = await debateRes.json();
      if (debateData.success) {
        setDebate(debateData.data);
        setSpeakers(debateData.data.speakers || []);
        setTimer(debateData.data.timer || { seconds_remaining: 300, total_seconds: 300, is_paused: true });
        
        if (debateData.data.ai_analysis) {
          setAiAnalysis(debateData.data.ai_analysis);
        }
      }

      // Fetch votes
      await fetchVotes();

      // Fetch media
      const mediaRes = await fetch(`/api/media?debate_id=${debateId}`);
      const mediaData = await mediaRes.json();
      if (mediaData.success) {
        setMedia(mediaData.data);
      }

      // Fetch comments
      const commentsRes = await fetch(`/api/comments?debate_id=${debateId}&limit=10`);
      const commentsData = await commentsRes.json();
      if (commentsData.success) {
        setComments(commentsData.data);
      }

      // Fetch AI analysis
      const aiRes = await fetch(`/api/ai?debate_id=${debateId}`);
      const aiData = await aiRes.json();
      if (aiData.success && aiData.data) {
        setAiAnalysis(aiData.data);
      }
    } catch (error) {
      console.error('Fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchVotes = async () => {
    try {
      const res = await fetch(`/api/voting?debate_id=${debateId}`);
      const data = await res.json();
      if (data.success) {
        setVotes(data.data);
      }
    } catch (error) {
      console.error('Vote fetch error:', error);
    }
  };

  const submitVote = async (choice: 'pro' | 'kontra') => {
    try {
      const res = await fetch('/api/voting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ debate_id: debateId, choice, category: 'main' })
      });
      const data = await res.json();
      if (data.success) {
        setUserVote(choice);
        setVotes(data.vote_summary);
      }
    } catch (error) {
      console.error('Vote error:', error);
    }
  };

  const submitComment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const content = (form.elements.namedItem('content') as HTMLInputElement).value;
    const username = (form.elements.namedItem('username') as HTMLInputElement).value;

    if (!content || !username) return;

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ debate_id: debateId, username, content })
      });
      const data = await res.json();
      if (data.success) {
        setComments([data.data, ...comments]);
        (form.elements.namedItem('content') as HTMLInputElement).value = '';
      }
    } catch (error) {
      console.error('Comment error:', error);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getSessionLabel = (session: string) => {
    const labels: Record<string, string> = {
      viewer: 'SESSION 1: VIEWER',
      education: 'SESSION 2: EDUCATION',
      enjoy: 'SESSION 3: ENJOY'
    };
    return labels[session] || session;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Loading debate...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass-card py-3 px-4 md:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-sky-500 to-orange-400 rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z"/>
            </svg>
          </div>
          <div>
            <h1 className="font-mono font-bold text-lg text-slate-800">edLive</h1>
            <p className="text-xs text-slate-500">Debate Command Center</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {debate?.status === 'live' && (
            <button className="btn-live flex items-center gap-2">
              <span className="live-indicator"></span>
              LIVE
            </button>
          )}
        </div>
      </nav>

      <main className="pt-20 pb-6 px-3 md:px-4 lg:px-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-4 md:mb-6">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <span className="badge-session flex items-center gap-1">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"/>
              </svg>
              {getSessionLabel(debate?.session || 'viewer')}
            </span>
            <span className="text-sm text-slate-500">
              ⏱ Timer: <span className="timer-display text-lg">{formatTime(timer.seconds_remaining)}</span>
            </span>
            {debate?.viewer_count > 0 && (
              <span className="text-sm text-slate-500 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
                </svg>
                {debate.viewer_count.toLocaleString()}
              </span>
            )}
          </div>
          <h2 className="text-2xl md:text-3xl font-mono font-bold text-slate-800">
            {debate?.title || 'Loading...'}
          </h2>
          <p className="text-slate-500 mt-1 text-sm md:text-base">
            Mosi: {debate?.mosi}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6">
          {/* Left Column */}
          <div className="lg:col-span-8 space-y-4 md:space-y-6">
            {/* Live Embed */}
            <div className="card">
              <div className="aspect-video bg-slate-900 rounded-lg relative overflow-hidden">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <svg className="w-16 h-16 text-slate-600 mx-auto mb-2" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/>
                    </svg>
                    <p className="text-slate-400 text-sm">TikTok Live Embed</p>
                  </div>
                </div>
                {debate?.status === 'live' && (
                  <>
                    <div className="absolute top-3 left-3">
                      <span className="btn-live text-xs">🔴 LIVE</span>
                    </div>
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-black/50 px-2 py-1 rounded-full">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                        <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
                      </svg>
                      <span className="text-white text-sm font-medium">{debate.viewer_count > 0 ? (debate.viewer_count / 1000).toFixed(1) + 'K' : '0'}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Speakers */}
            <div>
              <h3 className="text-xl font-mono font-bold text-slate-800 mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-sky-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                </svg>
                Pembicara
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {speakers.map((speaker) => (
                  <div 
                    key={speaker.id} 
                    className={`speaker-card ${speaker.is_active ? 'active' : ''} ${speaker.is_speaking ? 'speaking' : ''}`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm ${speaker.position === 'pro' ? 'bg-blue-500' : 'bg-red-500'}`}>
                        {speaker.avatar || speaker.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-sm">{speaker.name}</p>
                        <span className={speaker.position === 'pro' ? 'badge-pro' : 'badge-kontra'}>
                          {speaker.position.toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <div className="text-xs text-slate-400">{speaker.role}</div>
                    <div className="mt-2">
                      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${speaker.position === 'pro' ? 'bg-blue-500' : 'bg-red-500'}`}
                          style={{ width: `${speaker.logical_score}%` }}
                        />
                      </div>
                      <span className="text-xs text-slate-400">{speaker.logical_score}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Summary */}
            {aiAnalysis && (
              <div className="card bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200">
                <div className="flex items-center gap-2 mb-3">
                  <span className="ai-badge">AI SUMMARY</span>
                  <span className="text-xs text-slate-500">Ringkasan real-time oleh AI</span>
                </div>
                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <span className="text-sky-600 font-bold text-sm w-16 flex-shrink-0">PRO:</span>
                    <p className="text-sm text-slate-600">{aiAnalysis.pro_summary}</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-red-600 font-bold text-sm w-16 flex-shrink-0">KONTRA:</span>
                    <p className="text-sm text-slate-600">{aiAnalysis.kontra_summary}</p>
                  </div>
                  {aiAnalysis.fallacies && aiAnalysis.fallacies.length > 0 && (
                    <div className="pt-2 border-t border-purple-200">
                      <span className="text-xs font-bold text-purple-600">⚠️ LOGICAL FALLACY DETECTED:</span>
                      {aiAnalysis.fallacies.map((f, i) => (
                        <p key={i} className="text-sm text-slate-600 mt-1">
                          {f.speaker_name} menggunakan <span className="font-medium text-red-600">{f.fallacy_type}</span>
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Voting */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-mono font-bold text-slate-800 mb-0">Voting Publik</h3>
                <span className="text-xs text-slate-500">Total: {votes.total_votes.toLocaleString()} votes</span>
              </div>
              
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="flex items-center gap-1 text-blue-600 font-medium">
                      <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                      PRO
                    </span>
                    <span className="text-blue-600 font-bold">{votes.pro_pct}%</span>
                  </div>
                  <div className="vote-bar">
                    <div className="vote-bar-pro" style={{ width: `${votes.pro_pct}%` }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="flex items-center gap-1 text-red-600 font-medium">
                      <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                      KONTRA
                    </span>
                    <span className="text-red-600 font-bold">{votes.kontra_pct}%</span>
                  </div>
                  <div className="vote-bar">
                    <div className="vote-bar-kontra" style={{ width: `${votes.kontra_pct}%` }}></div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-4">
                <button 
                  onClick={() => submitVote('pro')}
                  disabled={userVote !== null}
                  className={`flex-1 py-3 rounded-lg font-semibold text-white transition-all ${userVote === 'pro' ? 'bg-blue-700' : 'bg-blue-500 hover:bg-blue-600'} disabled:opacity-50`}
                >
                  Vote PRO
                </button>
                <button 
                  onClick={() => submitVote('kontra')}
                  disabled={userVote !== null}
                  className={`flex-1 py-3 rounded-lg font-semibold text-white transition-all ${userVote === 'kontra' ? 'bg-red-700' : 'bg-red-500 hover:bg-red-600'} disabled:opacity-50`}
                >
                  Vote KONTRA
                </button>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-4 space-y-4">
            {/* Media Board */}
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-mono font-bold text-slate-800 mb-0 flex items-center gap-2">
                  <svg className="w-5 h-5 text-sky-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd"/>
                  </svg>
                  Media Board
                </h3>
                <button className="text-xs text-sky-600 hover:underline cursor-pointer">+ Tambah</button>
              </div>
              <div className="media-grid">
                {media.map((m) => (
                  <div key={m.id} className="aspect-square bg-slate-100 rounded-lg flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-sky-500 transition-all">
                    <div className="text-center">
                      <svg className="w-8 h-8 text-slate-400 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd"/>
                      </svg>
                      <span className="text-xs text-slate-500 mt-1 block">{m.type}</span>
                    </div>
                  </div>
                ))}
                {media.length === 0 && (
                  <div className="col-span-full text-center py-4 text-slate-400 text-sm">
                    Tidak ada media
                  </div>
                )}
              </div>
            </div>

            {/* Comments */}
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-mono font-bold text-slate-800 mb-0 flex items-center gap-2">
                  <svg className="w-5 h-5 text-sky-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd"/>
                  </svg>
                  Komentar Live
                </h3>
              </div>
              
              <div className="h-64 overflow-y-auto space-y-2 mb-3">
                {comments.map((comment) => (
                  <div key={comment.id} className="comment-bubble">
                    <p className="text-sm">{comment.content}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-slate-400">@{comment.username}</span>
                      <span className="text-xs text-orange-500">🔥 {comment.likes}</span>
                    </div>
                  </div>
                ))}
                {comments.length === 0 && (
                  <p className="text-sm text-slate-400 text-center py-4">Belum ada komentar</p>
                )}
              </div>
              
              <form onSubmit={submitComment} className="flex gap-2">
                <input 
                  name="username" 
                  placeholder="Username" 
                  className="w-1/3 px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  required
                />
                <input 
                  name="content" 
                  placeholder="Tulis komentar..." 
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  required
                />
                <button type="submit" className="btn-primary py-2 px-4 text-sm">Kirim</button>
              </form>
            </div>

            {/* Typing Challenge */}
            <div className="card bg-gradient-to-r from-orange-50 to-red-50 border-2 border-orange-400">
              <div className="text-center">
                <h4 className="font-mono font-bold text-orange-600 mb-2">🔥 TYPING CHALLENGE</h4>
                <p className="text-sm text-slate-600 mb-3">Spam 🔥 jika setuju!</p>
                <div className="flex justify-center gap-2 text-4xl">
                  <span className="animate-bounce">🔥</span>
                  <span className="animate-bounce" style={{ animationDelay: '0.2s' }}>🔥</span>
                  <span className="animate-bounce" style={{ animationDelay: '0.4s' }}>🔥</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-800 text-white py-6 px-4 mt-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-sky-500 to-orange-400 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z"/>
              </svg>
            </div>
            <span className="font-mono font-bold">edLive</span>
          </div>
          <p className="text-sm text-slate-400">© 2026 edLive - Ekosistem Pembelajaran Publik Berbasis Konflik Gagasan</p>
        </div>
      </footer>
    </div>
  );
}