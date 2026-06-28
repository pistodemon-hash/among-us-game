// ============================================================
// MEETING SYSTEM — discussion, AI dialogue, voting
// ============================================================

import { PLAYER_ROLES } from './constants.js';
import { generateDialogue, computeVote } from './ai.js';
import { tallyVotes } from './gameState.js';

/**
 * Initialize meeting state on the game state object.
 * @param {object} gs  - Game state
 * @param {object} caller - Player who called meeting
 * @param {object|null} body - Body that was reported (null if emergency)
 */
export function startMeeting(gs, caller, body) {
  gs.phase = 'meeting';
  gs.meetingCaller = caller;
  gs.meetingBody = body;
  gs.meetingPhase = 'discussion';
  gs.discussionTimer = gs.settings.discussionTime;
  gs.votingTimer = gs.settings.votingTime;
  gs.votes = {};
  gs.chatLog = [];
  gs.ejectedPlayer = null;
  gs.lastAccusation = null;

  // Generate AI opening statements (staggered)
  gs.pendingDialogue = buildDialogueQueue(gs, caller, body);
  gs.dialogueTimer = 0;
  gs.dialogueStep = 0;

  // Track who was called out
  gs.accusationCount = {};
}

/**
 * Build an ordered queue of AI dialogue lines for the discussion.
 */
function buildDialogueQueue(gs, caller, body) {
  const queue = [];
  const alive = gs.players.filter(p => p.isAlive);

  // Caller opens
  if (caller.isAI) {
    if (body) {
      queue.push({ player: caller, text: `I found ${getBodyName(body, gs.players)}'s body!` });
    } else {
      queue.push({ player: caller, text: 'Emergency meeting! Something is very wrong.' });
    }
  }

  // Shuffle rest of AI players and generate lines
  const aiPlayers = alive.filter(p => p.isAI && p.id !== caller.id);
  const shuffled = [...aiPlayers].sort(() => Math.random() - 0.5);

  for (const ai of shuffled) {
    const lines = generateDialogue(ai, gs.players, gs.bodies, gs);
    for (const line of lines) {
      queue.push({ player: ai, text: line, accusation: ai.accusationTarget });
    }
    // Small delay between players
    queue.push({ player: null, text: null, delay: 0.5 });
  }

  return queue;
}

function getBodyName(body, players) {
  const p = players.find(pl => pl.id === body.id);
  return p ? p.name : 'someone';
}

/**
 * Update meeting each frame.
 * Returns an action if the meeting phase changes.
 */
export function updateMeeting(gs, dt) {
  if (gs.phase !== 'meeting') return;

  gs.dialogueTimer -= dt;

  // Drain dialogue queue during discussion
  if (gs.meetingPhase === 'discussion') {
    gs.discussionTimer -= dt;

    // Play next dialogue line
    if (gs.dialogueTimer <= 0 && gs.pendingDialogue && gs.dialogueStep < gs.pendingDialogue.length) {
      const entry = gs.pendingDialogue[gs.dialogueStep];
      gs.dialogueStep++;
      if (entry.player && entry.text) {
        addChatLine(gs, entry.player, entry.text);
        if (entry.accusation) {
          gs.lastAccusation = { accuserId: entry.player.id, target: entry.accusation };
          if (!gs.accusationCount[entry.accusation]) gs.accusationCount[entry.accusation] = 0;
          gs.accusationCount[entry.accusation]++;
        }
      }
      gs.dialogueTimer = entry.delay || 1.2;
    }

    if (gs.discussionTimer <= 0) {
      gs.meetingPhase = 'voting';
      gs.dialogueTimer = 0;
      // Trigger AI votes
      scheduleAIVotes(gs);
    }
  }

  if (gs.meetingPhase === 'voting') {
    gs.votingTimer -= dt;
    gs.aiVoteTimer = (gs.aiVoteTimer || 0) - dt;

    // Drain AI votes queue
    if (gs.aiVoteTimer <= 0 && gs.pendingAIVotes && gs.pendingAIVotes.length > 0) {
      const next = gs.pendingAIVotes.shift();
      gs.votes[next.id] = next.vote;
      if (next.vote !== 'skip' && next.vote !== null) {
        const target = gs.players.find(p => p.id === next.vote);
        addChatLine(gs, next, `I'm voting ${target ? target.name : 'skip'}.`);
      } else {
        addChatLine(gs, next, 'I am skipping.');
      }
      gs.aiVoteTimer = 0.4 + Math.random() * 0.6;
    }

    // End voting when timer runs out or all alive have voted
    const aliveCount = gs.players.filter(p => p.isAlive).length;
    const voteCount = Object.keys(gs.votes).length;
    if (gs.votingTimer <= 0 || voteCount >= aliveCount) {
      concludeMeeting(gs);
    }
  }
}

function scheduleAIVotes(gs) {
  const aiVoters = gs.players.filter(p => p.isAlive && p.isAI);
  gs.pendingAIVotes = aiVoters.map(ai => {
    const vote = computeVote(ai, gs.players, gs.lastAccusation, gs);
    return { ...ai, vote };
  });
  gs.pendingAIVotes.sort(() => Math.random() - 0.5);
  gs.aiVoteTimer = 1;
}

function concludeMeeting(gs) {
  const { ejected, voteCounts, tied } = tallyVotes(gs);
  gs.meetingPhase = 'result';

  if (ejected) {
    const ejectedPlayer = gs.players.find(p => p.id === ejected);
    if (ejectedPlayer) {
      ejectedPlayer.isAlive = false;
      ejectedPlayer.isDead = true;
      ejectedPlayer.killedBy = 'ejected';
      gs.ejectedPlayer = ejectedPlayer;

      if (gs.settings.confirmEjects) {
        const wasImpostor = ejectedPlayer.role === PLAYER_ROLES.IMPOSTOR;
        addSystemLine(gs, `${ejectedPlayer.name} was ${wasImpostor ? 'an Impostor' : 'not an Impostor'}.`);
      } else {
        addSystemLine(gs, `${ejectedPlayer.name} was ejected.`);
      }
    }
  } else {
    if (tied) {
      addSystemLine(gs, 'The vote was tied. No one was ejected.');
    } else {
      addSystemLine(gs, 'No one was ejected (skipped).');
    }
  }

  // Schedule return to game after 3 seconds
  gs.meetingEndTimer = 3;
}

function addChatLine(gs, player, text) {
  if (gs.chatLog.length > 80) gs.chatLog.shift();
  gs.chatLog.push({
    id: Date.now() + Math.random(),
    playerId: player.id,
    name: player.name,
    color: player.color,
    text,
    isSystem: false,
    time: gs.elapsed,
  });
}

function addSystemLine(gs, text) {
  gs.chatLog.push({
    id: Date.now() + Math.random(),
    playerId: -1,
    name: 'SYSTEM',
    color: { hex: '#888', dark: '#444' },
    text,
    isSystem: true,
    time: gs.elapsed,
  });
}

/** Human player sends a chat message */
export function humanSendMessage(gs, text) {
  if (!text.trim()) return;
  addChatLine(gs, gs.humanPlayer, text.trim().slice(0, 120));
  // AIs might react to the message
  reactToHumanMessage(gs, text);
}

function reactToHumanMessage(gs, text) {
  const lower = text.toLowerCase();
  const aiPlayers = gs.players.filter(p => p.isAlive && p.isAI);
  const reactor = aiPlayers[Math.floor(Math.random() * aiPlayers.length)];
  if (!reactor) return;

  setTimeout(() => {
    if (gs.phase !== 'meeting') return;
    let response = null;
    if (lower.includes(reactor.name.toLowerCase())) {
      const reactions = [
        "Why are you pointing at me?!",
        "I was doing tasks the whole time!",
        "That's rich coming from you.",
        "Check your facts before accusing me.",
      ];
      response = reactions[Math.floor(Math.random() * reactions.length)];
    } else if (lower.includes('sus') || lower.includes('impostor')) {
      response = "Everyone's throwing accusations. Focus.";
    } else if (lower.includes('vote')) {
      response = "I'm voting based on evidence, not vibes.";
    }
    if (response) addChatLine(gs, reactor, response);
  }, 800 + Math.random() * 1200);
}

/** Human casts a vote */
export function humanVote(gs, targetId) {
  if (gs.meetingPhase !== 'voting') return;
  if (gs.votes[gs.humanPlayer.id] !== undefined) return;
  gs.votes[gs.humanPlayer.id] = targetId;
  const target = targetId === 'skip' ? 'skipping' : gs.players.find(p => p.id === targetId)?.name;
  addChatLine(gs, gs.humanPlayer, `I vote ${target}.`);
}
