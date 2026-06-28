// ============================================================
// MEETING SCREEN — discussion, chat, voting UI
// ============================================================

import { useState, useRef, useEffect } from 'react';
import { PLAYER_ROLES } from '../game/constants.js';
import { humanSendMessage, humanVote } from '../game/meeting.js';
import { Audio } from '../game/audio.js';

function PlayerCard({ player, votes, selfId, onVote, meetingPhase, anonymousVoting, myVote }) {
  const voteCount = anonymousVoting
    ? Object.values(votes).filter(v => v === player.id).length
    : Object.values(votes).filter(v => v === player.id).length;

  const votersForThis = anonymousVoting
    ? []
    : Object.entries(votes)
        .filter(([, v]) => v === player.id)
        .map(([pid]) => Number(pid));

  const hasVoted = myVote !== undefined;
  const isMySelf = player.id === selfId;

  return (
    <div
      className={`player-card ${!player.isAlive ? 'dead' : ''} ${myVote === player.id ? 'voted-for' : ''}`}
      style={{ borderColor: player.color.hex }}
    >
      {/* Avatar */}
      <div className="card-avatar" style={{ backgroundColor: player.color.hex }}>
        <div className="avatar-visor" />
        {!player.isAlive && <div className="dead-x">X</div>}
      </div>

      {/* Info */}
      <div className="card-info">
        <span className="card-name" style={{ color: player.color.hex }}>
          {player.name}{isMySelf ? ' (You)' : ''}
        </span>
        {!player.isAlive && <span className="card-dead">DEAD</span>}
        {meetingPhase === 'voting' && player.isAlive && voteCount > 0 && (
          <span className="vote-count">{voteCount} vote{voteCount !== 1 ? 's' : ''}</span>
        )}
        {!anonymousVoting && votersForThis.length > 0 && (
          <div className="voters-label">Voted by: {votersForThis.length}</div>
        )}
      </div>

      {/* Vote button */}
      {meetingPhase === 'voting' && player.isAlive && !isMySelf && !hasVoted && (
        <button
          className="vote-btn"
          onClick={() => { Audio.vote(); onVote(player.id); }}
        >
          VOTE
        </button>
      )}

      {myVote === player.id && (
        <div className="voted-indicator">VOTED</div>
      )}
    </div>
  );
}

function ChatLog({ chatLog, logRef }) {
  return (
    <div className="chat-log" ref={logRef}>
      {chatLog.map(entry => (
        <div key={entry.id} className={`chat-line ${entry.isSystem ? 'system-line' : ''}`}>
          {!entry.isSystem && (
            <span className="chat-name" style={{ color: entry.color?.hex || '#aaa' }}>
              {entry.name}:&nbsp;
            </span>
          )}
          <span className="chat-text">{entry.text}</span>
        </div>
      ))}
    </div>
  );
}

export function MeetingScreen({ gs, onUpdate }) {
  const [chatInput, setChatInput] = useState('');
  const logRef = useRef(null);
  const { humanPlayer, players, chatLog, votes, meetingPhase, discussionTimer,
          votingTimer, settings, ejectedPlayer } = gs;

  const myVote = votes[humanPlayer.id];

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [chatLog.length]);

  const handleSend = () => {
    if (!chatInput.trim()) return;
    humanSendMessage(gs, chatInput);
    setChatInput('');
    onUpdate();
  };

  const handleVote = (targetId) => {
    humanVote(gs, targetId);
    onUpdate();
  };

  const handleSkip = () => {
    humanVote(gs, 'skip');
    onUpdate();
  };

  const alivePlayers = players.filter(p => p.isAlive);
  const deadPlayers  = players.filter(p => !p.isAlive);

  return (
    <div className="meeting-screen">
      {/* Header */}
      <div className="meeting-header">
        <h2 className="meeting-title">
          {gs.meetingBody ? 'BODY REPORTED' : 'EMERGENCY MEETING'}
        </h2>
        <div className="meeting-info">
          {gs.meetingCaller && (
            <span>Called by <strong style={{ color: gs.meetingCaller.color.hex }}>
              {gs.meetingCaller.name}
            </strong></span>
          )}
          {gs.meetingBody && (
            <span> &mdash; {players.find(p => p.id === gs.meetingBody.id)?.name} was found dead</span>
          )}
        </div>
        <div className="meeting-timer">
          {meetingPhase === 'discussion' && (
            <span>Discussion: <strong>{Math.ceil(discussionTimer)}s</strong></span>
          )}
          {meetingPhase === 'voting' && (
            <span>Voting: <strong>{Math.ceil(votingTimer)}s</strong></span>
          )}
          {meetingPhase === 'result' && (
            <span className="result-label">
              {ejectedPlayer
                ? `${ejectedPlayer.name} was ejected!`
                : 'No one was ejected.'}
            </span>
          )}
        </div>
      </div>

      <div className="meeting-body">
        {/* Players panel */}
        <div className="players-panel">
          <div className="players-grid">
            {alivePlayers.map(p => (
              <PlayerCard
                key={p.id}
                player={p}
                votes={votes}
                selfId={humanPlayer.id}
                onVote={handleVote}
                meetingPhase={meetingPhase}
                anonymousVoting={settings.anonymousVoting}
                myVote={myVote}
              />
            ))}
            {deadPlayers.map(p => (
              <PlayerCard
                key={p.id}
                player={p}
                votes={votes}
                selfId={humanPlayer.id}
                onVote={() => {}}
                meetingPhase={meetingPhase}
                anonymousVoting={settings.anonymousVoting}
                myVote={myVote}
              />
            ))}
          </div>

          {/* Skip vote */}
          {meetingPhase === 'voting' && !myVote && (
            <button className="skip-btn" onClick={handleSkip}>
              SKIP VOTE
            </button>
          )}

          {/* Eject result */}
          {meetingPhase === 'result' && ejectedPlayer && settings.confirmEjects && (
            <div className={`eject-result ${ejectedPlayer.role === PLAYER_ROLES.IMPOSTOR ? 'impostor' : 'crewmate'}`}>
              {ejectedPlayer.name} was {ejectedPlayer.role === PLAYER_ROLES.IMPOSTOR
                ? 'AN IMPOSTOR' : 'NOT AN IMPOSTOR'}.
            </div>
          )}
        </div>

        {/* Chat panel */}
        <div className="chat-panel">
          <h3 className="chat-title">DISCUSSION</h3>
          <ChatLog chatLog={chatLog} logRef={logRef} />
          <div className="chat-input-row">
            <input
              className="chat-input"
              type="text"
              maxLength={120}
              placeholder="Say something..."
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
              disabled={meetingPhase === 'result'}
            />
            <button
              className="chat-send"
              onClick={handleSend}
              disabled={meetingPhase === 'result'}
            >
              SEND
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
