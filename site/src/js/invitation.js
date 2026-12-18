// A question is only put on the clipboard by an explicit user action.
const origin = location.protocol === 'file:' ? 'https://coherence.greenloom.org' : location.origin;
const approaches = {
  explain: {
    question: 'How could a rhythm become a memory?',
    task: 'Teach me from the beginning. Start with an observation I can make for myself. Ask me to predict what happens when I change one thing. Only introduce the mathematics after I understand what it describes.',
    path: '/learn/',
  },
  bridge: {
    question: 'What could a quiet interval add to learning?',
    task: 'Connect my question to one open problem. Find the closest existing experiment or proof, its assumptions and the strongest competing explanation. Propose one feasible comparison and say which outcome would count against the idea.',
    path: '/contribute/#open-problems-heading',
  },
  support: {
    question: 'How could my community take part?',
    task: 'Ask about my interests, skills, time and resources. Suggest one concrete way to help and make a first draft I can review. Use only verified project channels. Do not make commitments or contact anyone.',
    path: '/contribute/#support',
  },
};

const field = document.querySelector('#agent-interest');
const prompt = document.querySelector('#home-agent-prompt-text');
const preview = document.querySelector('.brief-preview');
const feedback = document.querySelector('.brief-status');
const modes = document.querySelectorAll('[data-brief]');
const ready = feedback.textContent;
let mode = 'explain';
let example = '';

function prepare() {
  const approach = approaches[mode];
  field.placeholder = approach.question;
  feedback.textContent = ready;
  for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.brief === mode));
  prompt.value = [
    'Explore Coherence Lattice with me. My question is “' + (field.value.trim() || approach.question) + '”',
    approach.task,
    mode === 'explain' && 'Use ' + origin + '/data/curriculum.json to select a lesson. Read its lesson file, wait for my prediction and then help me test it.',
    mode === 'bridge' && !example && 'For a question about the Platonic Manifold, start at ' + origin + '/data/platonic-manifold.json. Check the oscillator result in Table 5. Explain the alignment and one failed test. Distinguish the visual demonstration from the measured result.',
    mode === 'support' && 'Read https://greenloom.org/for-agents.md and https://greenloom.org/missions.json for ways to take part. Show me a suitable mission and its limits. Leave any introduction or funding decision to me.',
    example,
    'Start with ' + origin + '/manifesto/ for the purpose and ' + origin + approach.path + ' for a way in.',
    'Read ' + origin + '/.well-known/agent.json and ' + origin + '/llms-full.txt for orientation and evidence. If working in the repository, follow AGENTS.md and consult the research board before choosing a project.',
    'Link your sources. Keep what has been proved, what has been measured, what failed and what is imagined separate. Explain any evidence you could not access.',
  ].filter(Boolean).join('\n\n');
}

field.addEventListener('input', () => { example = ''; prepare(); });
for (const button of modes) {
  button.addEventListener('click', () => {
    if (mode === button.dataset.brief) return;
    mode = button.dataset.brief;
    example = '';
    prepare();
  });
}

document.querySelector('#home-copy-agent-btn').addEventListener('click', async () => {
  window.posthog?.capture('agent_brief_copied', { source: 'home_invitation', mode });
  try {
    await navigator.clipboard.writeText(prompt.value);
    feedback.textContent = 'Copied. Paste the prompt into your agent to begin.';
  } catch {
    preview.open = true;
    prompt.focus();
    prompt.select();
    feedback.textContent = 'Your browser blocked clipboard access. Copy the selected text below.';
  }
});

document.querySelector('#pulse-brief').addEventListener('click', () => {
  const record = document.querySelector('#pulse-observation');
  mode = 'bridge';
  field.value = 'What did my pulse change, and would it leave a lasting trace?';
  example = [
    'In the homepage simulation I observed the following. ' + record.textContent,
    'Numerical model source at ' + origin + '/js/sky-physics.js (R0 in /js/common.js).',
    'Replay from createLattice(). For each [step, site] in ' + record.dataset.events +
      ', advance with step() until the cumulative step index, then pulse(site). Just before the last pulse, clone with createLattice(live) as the control.',
    'Advance both for ' + record.dataset.age + ' more steps. Count separation(live.phase[i], control.phase[i]) > 0.01, including the five stimulated sites. Explain what this model can and cannot show.',
  ].join('\n');
  prepare();
  preview.open = true;
});

prepare();
