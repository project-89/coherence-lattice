// Keep the pooled result readable even with JS disabled or a failed fetch.
const select = document.querySelector('#model-choice');
const trialText = document.querySelector('#trial-count');
const key = 'CTRL_SubjOnly_300M_D256';
select.disabled = true;
fetch('../../data/platonic-manifold-steering.json')
  .then(response => response.json())
  .then(({ meta, per_recipient, pooled }) => {
    function render() {
      const recipient = per_recipient[select.value];
      const arm = recipient ? recipient.arms[key] : pooled[key];
      for (const [name, value] of [['target', arm.acc ?? arm.mean_acc], ['control', arm.null_b_acc ?? arm.mean_null_b]]) {
        document.getElementById(name + '-rate').textContent = (100 * value).toFixed(1) + '%';
        document.getElementById(name + '-bar').style.width = (100 * value) + '%';
      }
      const n = meta.n_fresh_pairs;
      trialText.textContent = recipient
        ? n + ' pairs. Each condition includes ' + n + ' swaps with this model.'
        : n + ' pairs × ' + meta.recipients.length + ' models. Each condition includes ' +
          (n * meta.recipients.length).toLocaleString('en-US') + ' swaps.';
    }
    select.addEventListener('change', render);
    render();
    select.disabled = false;
  })
  .catch(() => {
    select.value = 'all';
    trialText.textContent += ' Individual model data could not be loaded.';
  });

// The ordered dots are a tally, not fabricated identities for individual words.
const tally = document.getElementById('rank-grid');
const ranks = [...document.querySelectorAll('[data-rank]')];
const message = document.getElementById('rank-note');
fetch('../../data/platonic-manifold-oscillators.json').then(r=>r.json()).then(raw=>{
  const rates=raw.by_scale['300M'].cc_dirjw_zero_svd['512'].gpt2_wte;
  let hits;
  function drawTally(){
    const c=tally.getContext('2d');
    const styles=getComputedStyle(tally);
    const hit=styles.getPropertyValue('--rank-hit').trim() || '#097c73';
    const miss=styles.getPropertyValue('--rank-miss').trim() || '#c9d2d4';
    c.clearRect(0,0,tally.width,tally.height);
    for(let i=0;i<2000;i++){
      c.fillStyle=i<hits?hit:miss;
      c.beginPath();c.arc(8+(i%100)*16,8+Math.floor(i/100)*16,6.2,0,2*Math.PI);c.fill();
    }
  }
  function paint(rank){
    hits=Math.round(rates[rank]*20);
    drawTally();
    ranks.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rank===rank)));
    const line=hits.toLocaleString('en-US')+(rank==='top1'?' matched first. ':' matched in the top ten. ')+(2000-hits)+' missed.';
    message.textContent=line;
    tally.setAttribute('aria-label','Of 2,000 test tokens, '+line);
  }
  for(const b of ranks)b.onclick=()=>paint(b.dataset.rank);
  paint('top1');
  document.addEventListener('themechange',drawTally);
}).catch(()=>{
  tally.hidden=true;
  ranks.forEach(b=>b.disabled=true);
  message.textContent='The results file could not be loaded. See Table 5 in the paper.';
});
