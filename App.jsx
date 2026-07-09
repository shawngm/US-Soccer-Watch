import React, { useState, useMemo } from 'react';

const SEED_TEAMS = [
  { id: 't1', team_name: 'Fulham FC', league: 'Premier League', country: 'England', tier: 1, reason: 'Favorite club', active: true },
  { id: 't2', team_name: 'Manchester City', league: 'Premier League', country: 'England', tier: 1, reason: 'Watch Erling Haaland', active: true },
  { id: 't3', team_name: 'AC Milan', league: 'Serie A', country: 'Italy', tier: 2, reason: 'Americans Abroad Focus', active: true },
  { id: 't5', team_name: 'Real Madrid', league: 'LaLiga', country: 'Spain', tier: 3, reason: 'Big Story Matches', active: true },
  { id: 't7', team_name: 'Arsenal', league: 'Premier League', country: 'England', tier: 3, reason: 'Big Story Matches', active: true },
];

const SEED_PLAYERS = [
  { id: 'p1', player_name: 'Christian Pulisic', nationality: 'USA', senior_caps: 68, current_club: 'AC Milan', position: 'Winger', lineup_status: 'confirmed starter' },
  { id: 'p2', player_name: 'Antonee Robinson', nationality: 'USA', senior_caps: 46, current_club: 'Fulham FC', position: 'Left Back', lineup_status: 'likely starter' },
  { id: 'p3', player_name: 'Weston McKennie', nationality: 'USA', senior_caps: 53, current_club: 'Juventus', position: 'Midfielder', lineup_status: 'bench' },
];

const STORY_RULES = [
  { team_1: 'Real Madrid', team_2: 'Barcelona', story_type: 'Rivalry', boost: 60 },
  { team_1: 'Arsenal', team_2: 'Tottenham', story_type: 'Derby', boost: 60 },
];

const MOCK_MATCHES = [
  {
    id: 'm1',
    home_team: 'USA Senior',
    away_team: 'Mexico',
    competition: 'CONCACAF Nations League',
    match_type: 'knockout',
    kickoff_utc: new Date(Date.now() + 86400000 * 2).toISOString(),
    is_usa: true,
    usa_level: 'Senior',
    provider_english: 'TNT / Max',
    provider_spanish: 'Telemundo / Peacock',
    streaming_provider: 'Max / Peacock',
    provider_confidence: 'Confirmed',
    why_watch: 'Nations League Semifinal vs biggest regional rival.',
    related_players: [],
    story_tags: ['rivalry', 'knockout']
  },
  {
    id: 'm2',
    home_team: 'Fulham FC',
    away_team: 'Manchester City',
    competition: 'Premier League',
    match_type: 'tournament',
    kickoff_utc: new Date(Date.now() + 86400000 * 3).toISOString(),
    is_usa: false,
    provider_english: 'USA Network',
    provider_spanish: 'Telemundo',
    streaming_provider: 'Peacock',
    provider_confidence: 'Needs verification',
    why_watch: 'Your favorite club Fulham takes on Erling Haaland and the reigning champions.',
    related_players: ['Antonee Robinson'],
    lineup_status: 'likely starter',
    story_tags: ['Fulham', 'Haaland', 'USMNT player']
  },
  {
    id: 'm3',
    home_team: 'AC Milan',
    away_team: 'Inter',
    competition: 'Serie A',
    match_type: 'tournament',
    kickoff_utc: new Date(Date.now() + 3600000).toISOString(),
    is_usa: false,
    provider_english: 'CBS Sports',
    provider_spanish: 'Paramount+',
    streaming_provider: 'Paramount+',
    provider_confidence: 'Confirmed',
    why_watch: 'Derby della Madonnina featuring dynamic attacker Christian Pulisic in a major title race clash.',
    related_players: ['Christian Pulisic'],
    lineup_status: 'confirmed starter',
    story_tags: ['derby', 'title race', 'USMNT player']
  },
  {
    id: 'm4',
    home_team: 'USA U-20',
    away_team: 'France U-20',
    competition: 'FIFA U-20 World Cup',
    match_type: 'friendly',
    kickoff_utc: new Date(Date.now() + 86400000 * 5).toISOString(),
    is_usa: true,
    usa_level: 'U-20',
    provider_english: 'Unknown',
    provider_spanish: 'Unknown',
    streaming_provider: 'Unknown',
    provider_confidence: 'Unknown',
    why_watch: 'Crucial developmental clash against top youth program with unconfirmed streams.',
    related_players: [],
    story_tags: ['youth tournament']
  }
];

function convertKickoffToLocalTime(utcString) {
  const date = new Date(utcString);
  const options = { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Los_Angeles' };
  return date.toLocaleDateString('en-US', options) + ' PT';
}

function calculatePriorityScore(match) {
  let score = 0;
  if (match.is_usa) {
    if (match.usa_level === 'Senior') {
      score += 150;
      if (match.match_type === 'knockout') score += 75;
      else if (match.match_type === 'tournament') score += 25;
    } else if (match.usa_level === 'U-20') {
      if (match.match_type === 'knockout') score += 140;
      else if (match.match_type === 'tournament') score += 100;
      else if (match.streaming_provider && match.streaming_provider !== 'Unknown') score += 70;
      else score += 35;
    }
  } else {
    if (match.home_team === 'Fulham FC' || match.away_team === 'Fulham FC') score += 100;
    if (match.home_team === 'Manchester City' || match.away_team === 'Manchester City') score += 85;
    if (match.story_tags.includes('Haaland')) score += 25;
    if (match.related_players && match.related_players.length > 0) {
      score += 50;
      if (match.lineup_status === 'confirmed starter') score += 60;
      else if (match.lineup_status === 'likely starter') score += 30;
      else if (match.lineup_status === 'bench') score += 15;
    }
    const holdsStoryRule = STORY_RULES.some(r => 
      (r.team_1 === match.home_team && r.team_2 === match.away_team) ||
      (r.team_1 === match.away_team && r.team_2 === match.home_team)
    );
    if (holdsStoryRule || match.story_tags.includes('rivalry') || match.story_tags.includes('derby')) score += 60;
    if (match.story_tags.includes('title race')) score += 45;
  }
  if (match.provider_confidence === 'Confirmed') score += 20;
  if (match.provider_confidence === 'Unknown') score -= 20;
  return score;
}

function determinePriorityGroup(score) {
  if (score >= 150) return { label: 'USA Must Watch', color: 'bg-red-500 text-white' };
  if (score >= 100) return { label: 'Must Watch', color: 'bg-amber-500 text-black' };
  if (score >= 75) return { label: 'Strong Watch', color: 'bg-emerald-600 text-white' };
  if (score >= 50) return { label: 'Worth Tracking', color: 'bg-blue-600 text-white' };
  return { label: 'Full Schedule', color: 'bg-slate-600 text-slate-200' };
}

export default function App() {
  const [activeTab, setActiveTab] = useState('week');
  const [settings, setSettings] = useState({
    timezone: 'America/Los_Angeles', showSpanish: true, minPriorityScore: 0, 
    hideUnknownProviders: false, includeU20: true, includeStories: true,
    subscriptions: ['Peacock', 'USA Network', 'NBC', 'Paramount+', 'ESPN+', 'Max', 'TNT', 'TBS']
  });
  const [teamsList, setTeamsList] = useState(SEED_TEAMS);
  const [playersList, setPlayersList] = useState(SEED_PLAYERS);
  const [reminders, setReminders] = useState([]);
  const [hiddenMatches, setHiddenMatches] = useState([]);

  const processedMatches = useMemo(() => {
    return MOCK_MATCHES.map(match => {
      const score = calculatePriorityScore(match);
      const meta = determinePriorityGroup(score);
      return { ...match, priority_score: score, priority_label: meta.label, priority_color: meta.color };
    }).sort((a, b) => b.priority_score - a.priority_score);
  }, []);

  const filteredMatches = useMemo(() => {
    return processedMatches.filter(match => {
      if (hiddenMatches.includes(match.id)) return false;
      if (match.priority_score < settings.minPriorityScore) return false;
      if (settings.hideUnknownProviders && match.provider_confidence === 'Unknown') return false;
      if (!settings.includeU20 && match.usa_level === 'U-20') return false;
      if (!settings.includeStories && match.story_tags.includes('rivalry')) return false;
      return true;
    });
  }, [processedMatches, hiddenMatches, settings]);

  const matchesToday = filteredMatches.filter(m => new Date(m.kickoff_utc).toDateString() === new Date().toDateString());
  const usaMatchesOnly = filteredMatches.filter(m => m.is_usa);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans max-w-md mx-auto flex flex-col relative pb-20">
      
      <header className="sticky top-0 z-30 bg-slate-900 px-4 py-3 border-b border-slate-800">
        <h1 className="text-xl font-bold text-emerald-400">Soccer Watch Radar</h1>
        <p className="text-xs text-slate-400">PT • America/Los_Angeles</p>
      </header>

      <main className="flex-1 p-4 overflow-y-auto">
        
        {activeTab === 'week' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold border-l-4 border-emerald-500 pl-2">This Week</h2>
            {filteredMatches.map(m => <MatchCard key={m.id} match={m} settings={settings} onHide={() => setHiddenMatches([...hiddenMatches, m.id])} />)}
          </div>
        )}

        {activeTab === 'today' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold border-l-4 border-amber-500 pl-2">Today</h2>
            {matchesToday.length === 0 ? <p className="text-slate-500 text-sm">No matches today.</p> : matchesToday.map(m => <MatchCard key={m.id} match={m} settings={settings} />)}
          </div>
        )}

        {activeTab === 'usa' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold border-l-4 border-red-500 pl-2">USA Matches</h2>
            {usaMatchesOnly.map(m => <MatchCard key={m.id} match={m} settings={settings} />)}
          </div>
        )}

        {activeTab === 'players' && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold border-l-4 border-blue-500 pl-2">Americans Abroad</h2>
            {playersList.map(p => (
              <div key={p.id} className="bg-slate-800 p-3 rounded-lg text-sm">
                <span className="font-bold text-slate-200">{p.player_name}</span> • <span className="text-emerald-400">{p.current_club}</span>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'teams' && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold border-l-4 border-indigo-500 pl-2">Followed Clubs</h2>
            {teamsList.map(t => (
              <div key={t.id} className="bg-slate-800 p-3 rounded-lg text-sm">
                <span className="font-bold text-slate-200">{t.team_name}</span> • <span className="text-slate-400">{t.league}</span>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold border-l-4 border-slate-400 pl-2">Settings</h2>
            <div className="bg-slate-800 p-4 rounded-lg space-y-3 text-sm">
              <label className="flex justify-between">Show Spanish <input type="checkbox" checked={settings.showSpanish} onChange={e => setSettings({...settings, showSpanish: e.target.checked})} className="accent-emerald-500"/></label>
              <label className="flex justify-between">Hide Unknown Streams <input type="checkbox" checked={settings.hideUnknownProviders} onChange={e => setSettings({...settings, hideUnknownProviders: e.target.checked})} className="accent-emerald-500"/></label>
              <label className="flex justify-between">Include U-20 <input type="checkbox" checked={settings.includeU20} onChange={e => setSettings({...settings, includeU20: e.target.checked})} className="accent-emerald-500"/></label>
            </div>
          </div>
        )}

      </main>

      <nav className="fixed bottom-0 w-full max-w-md bg-slate-950 border-t border-slate-800 grid grid-cols-6 py-2 z-40 text-center">
        {['today', 'week', 'usa', 'players', 'teams', 'settings'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`text-[10px] uppercase font-bold tracking-tight ${activeTab === tab ? 'text-emerald-400' : 'text-slate-500'}`}>
            {tab}
          </button>
        ))}
      </nav>
    </div>
  );
}

function MatchCard({ match, settings, onHide }) {
  const hasAccess = settings.subscriptions.some(s => match.streaming_provider.includes(s) || match.provider_english.includes(s));
  
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 space-y-2 shadow-sm">
      <div className="flex justify-between items-start">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase">{match.competition}</span>
          <h3 className="font-bold text-slate-100">{match.home_team} vs {match.away_team}</h3>
        </div>
        <span className={`text-[10px] font-bold px-2 py-1 rounded ${match.priority_color}`}>{match.priority_label}</span>
      </div>

      <div className="bg-slate-900 rounded p-2 text-xs space-y-1">
        <div className="flex justify-between"><span className="text-slate-400">Kickoff:</span><span className="text-emerald-400 font-mono">{convertKickoffToLocalTime(match.kickoff_utc)}</span></div>
        <div className="flex justify-between"><span className="text-slate-400">Watch (EN):</span><span className="text-slate-200">{match.provider_english}</span></div>
        {settings.showSpanish && <div className="flex justify-between"><span className="text-slate-400">Watch (ES):</span><span className="text-slate-400">{match.provider_spanish}</span></div>}
      </div>

      <div className="flex gap-2">
        <span className={`text-[10px] px-2 py-0.5 rounded ${match.provider_confidence === 'Confirmed' ? 'bg-emerald-900 text-emerald-300' : 'bg-amber-900 text-amber-300'}`}>{match.provider_confidence}</span>
        {match.provider_confidence !== 'Unknown' && <span className={`text-[10px] px-2 py-0.5 rounded ${hasAccess ? 'bg-indigo-900 text-indigo-300' : 'bg-rose-900 text-rose-300'}`}>{hasAccess ? '✓ Subscribed' : '✕ Missing Sub'}</span>}
      </div>

      <div className="text-xs bg-slate-900/50 p-2 rounded border-l-2 border-emerald-500 text-slate-300"><strong>Why watch:</strong> {match.why_watch}</div>
      
      {match.related_players?.length > 0 && (
        <div className="text-[10px] bg-slate-900 p-1.5 rounded flex justify-between text-slate-300">
          <span>🇺🇸 {match.related_players.join(', ')}</span><span className="text-emerald-400 uppercase font-bold">{match.lineup_status}</span>
        </div>
      )}

      {onHide && <button onClick={onHide} className="text-[10px] w-full text-slate-500 hover:text-slate-300 bg-slate-900 py-1 rounded mt-1">✕ Hide Match</button>}
    </div>
  );
}
