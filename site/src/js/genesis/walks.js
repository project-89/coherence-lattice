// Field trips are recipes for real trials. Every observation below is made
// on the requested tick of the same engine used for free play and export.
// Text specific to the demonstration is released on leaving the recipe.
import {byId, urlOf} from './atlas.js';
import {DEFAULT_SEED, TRIAL_BUNDLE, tapeFor} from './engine.js';
import {comparison} from './pairs.js';

const n=(x,d=2)=>x.toLocaleString('en-US',{maximumFractionDigits:d});
const pct=x=>n(100*x,1)+'%';
const small=x=>Math.abs(x)<1e-10?'below 10⁻¹⁰':n(x,5);
const step=(scene,title,ask,verb,to,report,options={})=>({
  scene,title,ask,verb,to,report,from:0,...options
});
function light(from,to,title,ask,verb,report){
  return step('origin',title,ask,verb,to,report,{preset:4,from});
}

const first={
  id:'first',title:'From a spark to a sea',image:'sea',continuous:true,
  entry:'Follow the first two clocks into an ocean, a listening ring and a garden.',
  note:'Every step continues the same sheet. We supply new clocks, a ring and a task. Follow the old clocks and links right through to the last choice.',
  take:'Reverse the season in one fork. Does a lesson that helped yesterday get in the way tomorrow? Try two mornings with the same ending.',
  items:[
    light(0,52,'What can one light do?',
      'Follow the tip of the hand. The wave draws its height as the hand turns.',
      'Let it turn',a=>'The tip is now at '+n(a.angle)+' radians. Its height and the wave are two ways of seeing the same motion. Give that rhythm something to answer.'),
    light(52,154,'What changes with a neighbour?',
      'Give it a companion with a different speed. Will the faster clock leave the slower one behind?',
      'Bring them together',a=>'The hands began 2.22 radians apart. The gap is now '+n(a.separation)+' radians. Each pulls the other, and their link changes too.'),
    light(154,239,'What can travel without a messenger?',
      'Surround the pair with clocks. Each feels only the neighbours immediately beside it.',
      'Grow the field',a=>'The original pair is inside these '+n(a.count)+' clocks. No central clock told them where to point.'),
    light(239,360,'Does the whole have to agree?',
      'A wider field arrives with a wave already in it. Watch a kick at the centre. Can close neighbours agree even while the whole field turns in different directions?',
      'Follow the ripple',a=>'Nearby agreement is '+n(a.alignment)+'. The length of the average hand across the field is '+n(a.order)+'. A small average can hide a great deal of local order.'),
    light(360,474,'Where did our first lights go?',
      'Open the ocean. Every hand, turning speed and internal link in the old patch will still be there.',
      'Open the ocean',a=>n(a.count)+' clocks are moving. Try Old centre in the view menu to see the boundary of the previous field. The colours and heights both come from angles.'),
    light(474,556,'Can the ocean listen to itself?',
      'Connect 32 places through a ring of clocks. A second ring hears exactly the same water, but only the first can pull back.',
      'Add the ring',a=>'Both rings have heard '+n(a.age)+' steps of water. Their alignment is '+n(a.matched)+'. So far their histories agree.'),
    light(556,607,'What remains of a touch?',
      'Turn one hand on just the first ring. On separate copies, put all the hands back in step and ask whether a test pulse feels different.',
      'Touch one ring',a=>'A difference of '+n(a.trace,6)+' radians survives in the one-step test. The angles were matched, so the difference came through changed links. Try Trace, then Match test links in Controls.'),
    light(607,672,'Can a change become useful?',
      'Give the same ring a garden. Sun and rain turn its hands. Two new valves start equal. Which will open before gold reveals the thirsty flower?',
      'Plant the garden',a=>a.held===1?'Neither opened. Gold shows which flower needed water. The ring now has an observation and an outcome. Give the links time to change.':'The first preference measured '+n(a.preference,4)+'. Inspect the valves in Measure.'),
    {...light(672,776,'A second morning',
      'The weather returns. During the night, the ring keeps turning. Will it send water anywhere this time?',
      'Watch the valves',a=>'The preference is '+n(a.preference,4)+'. '+(Math.abs(a.preference)<=.01?'It held.':'The '+(a.preference>0?'right':'left')+' valve opens and sends a pulse into the ocean.')+' The thirsty flower is still hidden.'),view:'estuary'},
    {...light(776,924,'Will the other flower get a turn?',
      'Wait for gold. On the third morning the sky changes. Does the water change course too?',
      'Follow the water',a=>'Across '+a.days+' mornings the ring chose correctly '+a.tended+' times, missed '+a.incorrect+' and held '+a.held+'. The last weather cue alone gives the answer here. Try the same ending for both mornings.'),view:'estuary'}
  ]
};

const scale={
  id:'scale',title:'Inside a point',image:'children',
  entry:'Try to forget a detail without losing an answer.',
  note:'Each stop isolates one question about scale. A current reading, a prediction and a completely reconstructible history need different guarantees.',
  take:'Find a setting where the simpler model wins. Which quantity did it preserve, and how long did the advantage last?',
  items:[
    step('origin','Can a group predict a wave?',
      'Before time moves, gold predicts above a line and blue predicts on or below it. Dark tiles have no safe answer. How much can we predict?',
      'Check two steps later',2,a=>n(a.issued)+' of 4,096 predictions met the margin. Of these, '+n(a.missed)+' were wrong. Extrapolating the mean everywhere made '+n(a.blindMissed)+' mistakes. Compare the coverage too.',{preset:7}),
    step('fibres','What if one member changes?',
      'Two calculations group 256 clocks with identical siblings. At tick 24 we touch a single clock. Only A separates it first.',
      'Touch a sibling',50,(a,b)=>n(a.active)+' groups in A retain the response with phase error '+small(a.phase)+'. B keeps '+n(b.active)+' groups and misses the touch. Exact symmetry bought the shortcut.',{pair:true}),
    step('frontier','What if the sheet went on forever?',
      'One tile repeats. A touch breaks that symmetry in one place. Only A opens a new layer each tick. How soon does B lose a neighbour?',
      'Watch the edge',38,(a,b)=>'A kept '+n(a.states)+' cells with '+a.misses+' mismatches in the full check. B first disagreed on tick '+b.first+' and now differs at '+n(b.misses)+' addresses. Pink marks the cost of a closed edge.',{pair:true}),
    step('handoff','Where can an average lie?',
      'Look at the seam. A checks the distance to the decision boundary. B uses a single average everywhere. These are two readings of the same instant.',
      'Count the mistakes',0,(a,b)=>'A could group '+n(a.coverage,1)+'% of the interfaces and made '+a.errors+' wrong decisions. B grouped them all and made '+b.errors+'.',{pair:true}),
    step('healing','Can a link repair an error?',
      'Begin with the same mismatch. Expose B to a larger disturbance. Which stays inside the region where the error bound applies?',
      'Apply both drives',240,(a,b)=>'The gentle drive ends with gap '+n(a.gap,3)+'. The stronger drive ends at '+n(b.gap,3)+' and leaves the certified region. Outside it, recovery needs a fresh test.',{pair:true}),
    step('microscope','Can a nearly perfect fold run too fast?',
      'Let the same gentle wave fade in a fine cube and in two folded versions. In one the blocks are rigid. In the other, neighbouring links share the bend.',
      'Measure the decay',299,a=>'The rigid wave fades '+n(a.rigidRatio)+' times as fast as the fine one. Sharing the bend brings that ratio to '+n(a.seriesRatio,3)+'. Try a shorter, stronger wave before generalising.',{view:'decay'}),
    step('spin','Does the order of turns matter?',
      'Walk the two sides of a square in opposite orders. First use parallel rotation axes. Then cross the axes at a right angle.',
      'Compare the routes',70,(a,b)=>'The two endpoints are separated by '+n(a.angle,1)+'° with parallel axes and '+n(b.angle,1)+'° with crossed axes. Remembering only the amount of turning would lose the path.',{pair:true})
  ]
};

const space={
  id:'sky',title:'Making a ruler out of light',image:'shadow',
  entry:'Measure a distance, cool a universe and follow a ray around a black hole.',
  note:'The first two experiments test models of geometry. The next two compare predictions with observations. The black hole is a reference calculation, and the final echo is hypothetical.',
  take:'Change one assumption about your ruler. Which observations actually distinguish the result from the original?',
  items:[
    step('ranging','Can a journey get longer without moving its ends?',
      'Send a pulse through a restless patch of the sheet. Its twin crosses the same span with its link strengths held fixed.',
      'Send the pulse',218,a=>'Arrival takes '+n(a.live)+' wave units in the living medium and '+n(a.fixed)+' in the fixed control. A delay changes this signal ruler. Gravity would require further evidence.',{initial:{repeat:false}}),
    step('simplices','What can a good fit conceal?',
      'Read two recorded runs built from small pieces of geometry. Follow the volume of each slice. Does one narrow peak tell you how the whole space spread out?',
      'Read the profiles',84,(a,b)=>'The late profile scores are '+n(a.score,3)+' and '+n(b.score,3)+'. The plots show where the volume sits. A fit to this shape alone cannot establish the origin of spacetime.',{pair:true}),
    step('afterglow','What colour was the sky?',
      'Stretch the wavelengths of hot light by a factor of 1,100. Watch the peak travel into microwaves. At the end, compare with FIRAS observations.',
      'Let the light stretch',540,a=>'In this reference expansion, the temperature falls to '+n(a.temperature,4)+' kelvin. Try Residuals to see the small differences from measured light.',{view:'light'}),
    step('expansion','How long is the cosmic ruler?',
      'Use the same seven distances and the same expansion model. Change only the length assigned to a repeating pattern in the distribution of matter.',
      'Compare the rulers',55,(a,b)=>'Moving the ruler from 147 to 157 megaparsecs changes the weighted discrepancy from '+n(a.chi,1)+' to '+n(b.chi,1)+'. The model and the choice of ruler both matter.',{pair:true}),
    step('horizon','What can return from the dark?',
      'Look through a simulated camera at a nonrotating black hole. The glow comes from an illustrative disk. Where did the light in the upper arc begin?',
      'Follow the image',92,()=> 'The light can bend around the back of the disk. The next experiment takes away the glow and keeps two individual paths.',{view:'lens'}),
    step('horizon','How close can two fates be?',
      'Send rays past the same hole. Their offsets differ by only two thousandths of a horizon radius. Will both come back?',
      'Release the rays',260,(a,b)=>'A reaches the horizon at radius '+n(a.closest)+'. B escapes after '+n(b.bend,1)+'° of excess bending. The boundary between the two lies inside that tiny change of aim.',{pair:true}),
    step('echoes','What would silence rule out?',
      'Imagine a first echo with the same starting strength in two templates. Let a frequency-dependent filter act on just one.',
      'Apply the filter',45,(a,b)=>n(a.surviving,1)+'% and '+n(b.surviving,1)+'% survive in this example. A search sensitive to one template could miss the other. This comparison does not claim a detection.',{pair:true})
  ]
};

const twist={
  id:'twist',title:'Threads from noise',image:'threads',
  entry:'Follow two threads through a turning field. Try to keep their link alive as you fold the field.',
  note:'Two colours follow two families of directions in a three-dimensional box. A thread that leaves one wall continues through the opposite wall. We chose a starting field that makes a link easy to see. Then we try to break the result.',
  take:'Try Direct 7. Its net winding survives two smaller step sizes. Can you find a direction that reveals a single linked pair? Can another direction hide it?',
  items:[
    step('soup','What can a tangle become?',
      'Each point has a clock and a spin. Nothing tells them to make rings. Follow two directions through the spins as the neighbours adjust to one another.',
      'Let it settle',175,a=>'We have '+a.gold+' gold loop and '+a.mint+' mint loop. Turn the box. The gold loop passes through the mint one once. The linking number is '+n(a.linked)+'. Its sign tells us the orientation.',{view:'threads'}),
    step('soup','Where is the twist?',
      'Look inside the same field. A glow marks where the spin wraps around its space of possible directions. Blue and gold show opposite senses of turning.',
      'Watch it gather',175,a=>'The signed volume estimate gives '+n(a.integral,5)+'. An independent count of how often the field covers a direction gives '+n(a.degree)+'. This integer belongs to the whole box.',{from:46,view:'core'}),
    step('soup','Can two answers both be right?',
      'Ask each cube of eight neighbours to share a direction. A checks the spins and the clocks. B checks the spins alone. Look for pink wherever a clock vortex would change.',
      'Test both rules',175,(a,b)=>'Both proposals keep spin winding '+n(a.degree)+'. A can pool '+a.pooled+' groups and changes '+a.changes+' clock faces. B changes '+b.changes+'. Even A would raise energy by '+pct(a.delta/a.energy)+'.',{from:140,pair:true,rate:9}),
    step('soup','Will tomorrow still be the same?',
      'Keep A untouched. In B, apply the guarded fold and let the field settle again. Count the pieces of clock vortex at the end.',
      'Fold B and continue',175,(a,b)=>'The fold changed no signed face at the instant we applied it. Later A has '+a.segments+' segments and B has '+b.segments+'. Keeping the twist today left room for a different tomorrow.',{view:'vortices',from:139,preset:4,baseline:true,rate:8}),
    step('soup','How much can we trust the first picture?',
      'Go back to the very same disorder. Let B take two smaller steps for every step in A. Compare the final winding after the same amount of simulated time.',
      'Halve the step',175,(a,b)=>'At time '+n(a.time)+', A has net winding '+n(a.degree)+' and B has '+n(b.degree)+'. The difference survives three more halvings in a separate calculation. The first pair is a real feature of one numerical run.',{view:'threads',from:10,baseline:true,preset:3}),
    step('soup','Does every box grow a twist?',
      'Here are the original 448 trials after cooling. Each light is one start whose unit core persisted through a second inspection. Compare open walls with walls that loop back.',
      'Read the pattern',0,()=>'With 16 sites across and shared living links, 19 of 32 looping boxes passed and 0 of 32 open boxes passed. The boundary is part of the experiment. These are candidate field structures. Identifying a particle would take more evidence.',{view:'cohorts'})
  ]
};

const matter={
  id:'matter',title:'Who leaves together?',image:'exchange',
  entry:'Look inside an atom. Change a bond. Watch three nuclei trade partners.',
  note:'We move from an exploratory lattice to quantum chemistry. Compare motion along a straight line with a glancing collision in a plane. Each stop explains its inputs in Science.',
  take:'Keep the total energy fixed and sweep the starting phase. Do the outcomes change again when you halve the integration step?',
  items:[
    step('nuclei','Can a twist hold together?',
      'Begin with a winding pattern in a candidate model of matter. The two boxes put different rules on their outer walls. Which feature will stay the same?',
      'Change the walls',48,(a,b)=>'The angular shape agrees. The recorded binding fractions are '+n(a.saved,3)+'% and '+n(b.saved,3)+'%. A boundary choice can affect a physical inference.',{pair:true}),
    step('flux','Can the field take a shortcut?',
      'Follow a connected route carrying a prescribed charge between its ends. Remove one segment from B. Check the charge before comparing the cost.',
      'Break the route',249,(a,b)=>'The largest charge mismatch is '+small(a.mismatch)+' in A and '+n(b.mismatch)+' in B. The broken route fails the constraint. Its low cost could not rescue it.',{pair:true}),
    step('exclusion','Where does the third electron go?',
      'Open two lithium calculations. A enforces separation of like-spin states. B lets them share. Follow the outer orbital in each.',
      'Look inside lithium',192,(a,b)=>'The average radius is '+n(a.radius)+' bohr in A and '+n(b.radius)+' in B. The exclusion condition changes the shape we see. This comparison supplies that condition.',{pair:true}),
    step('atoms','How much does it cost to remove an electron?',
      'Open the spherical model of gold. Follow its density, then compare the ionisation estimate with a reference measurement.',
      'Inspect gold',120,a=>'The estimate is '+n(a.energy,3)+' eV. The reference is '+n(a.nist,3)+' eV. The gap matters. This calculation uses effective inputs and leaves a first-principles bridge open.',{view:'volume'}),
    step('bonding','Does a bright bridge mean a bond?',
      'Take two hydrogen nuclei the same distance apart in both trials. Change the spin state. Compare the charge between them with the energy of two separate atoms.',
      'Change the spin',155,(a,b)=>'The pair sits '+n(Math.abs(a.delta),1)+' millihartree below the separated reference in A and '+n(b.delta,1)+' above it in B. The energy comparison tells us what the glow alone could not.',{pair:true}),
    step('collision','Which atoms leave together?',
      'An atom of heavy hydrogen approaches a vibrating hydrogen molecule. The energy is the same in both launches. We change only the timing of the vibration.',
      'Launch both',600,(a,b)=>'A '+(a.exchange?'exchanges partners':'rebounds')+' and B '+(b.exchange?'exchanges partners':'rebounds')+'. Both started at '+n(a.total,1)+' kcal/mol in this collinear model. Open Electron cloud and rewind to look inside.',{pair:true}),
    step('molecule','What if the atom misses the centre?',
      'Now give all three atoms room to turn. The browser solves for their three electrons at each step. Shift the incoming atom sideways by a fifth of a Bohr radius in B.',
      'Change the aim',600,(a,b)=>'Trial A '+(a.exchange?'traded partners':'kept the original pair')+' at '+n(a.time,1)+' femtoseconds. Trial B '+(b.exchange?'traded partners':'kept the original pair')+' at '+n(b.time,1)+'. Those are the times when each exit was confirmed. Try halving the time step in Controls.',{pair:true}),
    step('reactions','How does a ring close?',
      'Here the motion follows calculated positions along a reaction path. Follow the two approaching pairs of carbon atoms as a six-membered ring forms.',
      'Trace the path',26,a=>'Six carbons and ten hydrogens. The two monitored links finish at '+n(a.bond1)+' and '+n(a.bond2)+'. Their order never crosses on this path. Frames mark progress along the curve. There is no time scale.',{preset:2}),
    step('bond-clock','Can one turning hand describe a bond?',
      'In a small hydrogen model the electronic states in one symmetry sector fit on a dial. Both trials stop turning when the energy looks close. A also checks the force. Watch the gold error traces.',
      'Let the nuclei move',516,(a,b)=>'Forces outside tolerance in A and B reached '+a.misses+' of '+a.checks+' and '+b.misses+' of '+b.checks+', respectively. A needed '+a.work+' hand corrections. B needed '+b.work+'. Switch to Hand and cloud to see what the angle means.',{pair:true,view:'audit'}),
    step('compass','Can an error change who leaves together?',
      'Now let a hand turn through a sequence of planes to find the force on three nuclei. The two launches are identical. We deliberately chose an aim near a change of outcome.',
      'Release the pair',430,(a,b)=>'With force checks, '+(a.exchange?'C leaves with a partner':'A and B stay together')+'. With energy alone, '+(b.exchange?'C leaves with a partner':'A and B stay together')+'. The direct calculation favours the exchange. At the wider margin of 0.8 bohr both approaches agree.',{pair:true,view:'flight'}),
    step('torsion','Why is this bond hard to turn?',
      'Follow a calculated sequence of formamide geometries from flat to twisted. Does the light at the centre of the bond fade as the energy rises?',
      'Twist the bond',6,a=>'A quarter turn costs '+n(a.cost)+' kcal/mol in this constrained scan. Midpoint density rises slightly even as a sharing channel weakens. The light alone would have been a poor guide.')
  ]
};

const memory={
  id:'memory',title:'Where does a memory live?',image:'swimmers',
  entry:'Disturb a sheet, follow a wake and teach a little body a rule.',
  note:'These small models test different ways of leaving a trace. The last experiment opens archived evidence about the cost of remembering.',
  take:'Teach a second rule. Can the body recall the first without getting stuck when the world changes?',
  items:[
    step('witness','What if the wave is already gone?',
      'At this instant all the hands match. Only A keeps the differences in its links. Can the very next step reveal that a wave passed?',
      'Advance once',73,(a,b)=>'The difference opens to '+n(a.phase,5)+' radians in A and '+n(b.phase,5)+' in B. A photograph of the hands could have missed the memory.',{pair:true,from:72}),
    step('tissue','Can a pattern mend?',
      'Turn the same patch in two sheets. Only A favours two opposing directions. Compare each disturbed region with an untouched twin.',
      'Turn the patch',505,(a,b)=>'After the turn, '+a.near+' of '+a.turned+' cells in A and '+b.near+' in B come close to their untouched twins at this tick. A tendency we put into the model matters.',{pair:true,from:310}),
    step('tidepool','Can a swimmer feel its own wake?',
      'Let each swimmer steer by the water beside it. In B, remove the wakes. Can changing the water alter a future choice of direction?',
      'Follow the wakes',200,(a,b)=>'The swimmers in A have moved '+n(a.distance)+' sites on average from their no-wake twins. B gives '+n(b.distance)+'. Here a trace in the environment can change later motion.',{pair:true}),
    step('organism','Can a place teach a body?',
      'Sun, then rain. Open the left gate for a lesson and take the outcome away on the next visit. The links in B stay fixed.',
      'Give one lesson',110,(a,b)=>'A pulls left with strength '+n(Math.abs(a.pull),3)+'. B gives '+n(b.pull)+' and holds. We supplied the cues, the teaching signal and a way to act.',{pair:true}),
    step('bells','What order did the notes arrive in?',
      'Compare two histories that contain the same sounds. Reverse their order. In B the sounds arrive together.',
      'Strike the bells',15,(a,b)=>'The spacing between the two order traces is '+n(a.gap,3)+' in A and '+n(b.gap)+' in B. A signal spread across time can carry more than a list of its parts.',{pair:true}),
    step('histories','Can history change the same reply?',
      'Each experiment contains twins. In A their histories have opposite order. In B they match. Give all four the same probe.',
      'Send the probe',78,(a,b)=>'Relative to quiet copies, the twins differ by '+n(a.contrast,4)+' in A and '+n(b.contrast)+' in B. The difference depends on what happened before.',{pair:true}),
    step('fold','Can memory survive a mirror?',
      'Send an ordered memory to a reflected frame. A also reflects the stored operations. B moves only the incoming signal.',
      'Change coordinates',36,(a,b)=>'The recall error is '+small(a.residual)+' in A and '+n(b.residual)+' in B. Moving the stored operations is part of moving the memory.',{pair:true,view:'wake'}),
    step('return','Is a longer memory always better?',
      'Open an archived comparison with a Markov filter. A rule disappears and then returns. Does an advantage on return survive the cost of switching away?',
      'Count the encounters',23,a=>'The reversible memory gains '+n(a.gap,1)+' points on return. Across all seven windows it ends '+n(Math.abs(a.all))+' points behind. The full claim failed.')
  ]
};

const experience={
  id:'limits',title:'What could a test tell us?',image:'turn',
  entry:'Send two pulses, then try to fool a proposed test of consciousness.',
  note:'We can measure physical responses and test how specific they are. None of these experiments can establish the presence or absence of subjective experience.',
  take:'Design a system you would expect to fool this rule. What observation could make you reconsider?',
  items:[
    step('response','How far does a touch matter?',
      'Disturb a ring and compare it with a quiet copy. Cut the route out of the touched region. Look for changes on the far side.',
      'Touch the ring',86,a=>'Beyond the touched arc, the intact response is '+n(a.reach,4)+'. Cutting its routes leaves '+n(a.severed,4)+'. This tests transmission through the links.',{view:'cut'}),
    step('sequence','Can timing fool us?',
      'Swap two touches. A linear system can respond differently just because one pulse has had longer to fade. Subtract the separate responses first.',
      'Subtract the singles',110,(a,b)=>'The corrected contrast is '+n(a.contrast,5)+' in A and '+small(b.contrast)+' in linear B. This reveals a nonlinear interaction. It leaves the question of experience open.',{pair:true}),
    step('decoys','How easily can a test be fooled?',
      'Use two rules on the same synthetic examples. A asks for four properties. B accepts persistent loops alone. How many of the 220 decoys get through?',
      'Try the decoys',15,(a,b)=>'A admits '+a.wrong+' decoys and misses '+a.missed+' designed targets. B admits '+b.wrong+' decoys. These targets are constructions whose mechanisms we know.',{pair:true,rate:3}),
    step('passive','What happens on human recordings?',
      'Leave the synthetic examples. These are previously computed checks on sleep recordings. Follow the raw separation and then the matched controls.',
      'Open the results',15,a=>n(a.survivors)+' of 16 candidate measures passed the full passive test. This does not formally fire F3-passive-static: the passive approach remains unresolved, and only the ANPHY-Sleep curvature interpretation is cleanly rescinded. A passive recording also cannot answer a question that requires an intervention.',{rate:3})
  ]
};

// The same two water fields run through every stop. The test site and
// clock times are fixed in the tape, independently of the measured gaps.
const tide=(from,to,view,title,ask,verb,report)=>
  step('tidepool',title,ask,verb,to,report,{preset:8,from,view});
const wake={
  id:'wake',title:'After the swimmers',image:'swimmers',continuous:true,
  entry:'Take a swimmer apart. Can the water alone remember a visitor?',
  note:'One continuous experiment in two pools of clocks. In the twin, the same swimmers leave no wakes. Take away one ability at a time, then ask both pools the same question.',
  take:'Choose Erase the link difference or Readers without sensing in the Guide. Can either pair still separate? Try Nothing but clocks to begin without swimmers.',
  items:[
    tide(0,99,'water','Can a place keep a memory?',
      'Each swimmer reads the water with two feelers and sends out a pulse once a beat. A second pool starts exactly the same. Only the pulses are missing there.',
      'Leave a wake',a=>'The swimmers sent '+a.total+' pulses. Their twins sent none. A ring marks each pulse. The two pools now differ by '+n(a.field,3)+' radians across their clocks.'),
    tide(99,135,'tracks','Take away sensing',
      'Cut the signal from water to both sets of feelers. Mint marks live swimmers. Gold traces the twins. Must they move together now?',
      'Cut the signal',a=>'The mean gap is '+n(a.distance,3)+' sites. Cutting the signal leaves the bodies with different clock angles, positions and headings.'),
    tide(135,171,'water','Take away steering',
      'The side clocks can still tick. Stop letting them turn the body. Watch the tips of the old curved trails.',
      'Hold the headings',a=>'The marked body is turning at '+n(a.turn)+' radians per unit time. Its centre still sets its speed and can send a pulse into the water.'),
    tide(171,235,'water','Let the last beat fall',
      'Stop forward motion first. Give the swimmers time to beat in place, then switch off their pulses too.',
      'Stop and listen',a=>'The marked swimmer moves at '+n(a.pace)+' sites per unit time. The pool has received '+a.total+' pulses. The clocks in the water still pull on one another.'),
    tide(235,269,'echo','Remove every swimmer',
      'Each thread compares one link with its twin. Mint is stronger here, gold is stronger there. Lift out the bodies without touching a single water clock.',
      'Lift the swimmers',a=>'There are '+a.bodies+' swimmers. The typical link difference is '+n(a.linkGap,5)+'. Two things still differ in the water, the hands and the links.'),
    tide(269,309,'water','Make the water look identical',
      'Give every hand the same direction and free speed. Keep every link. Wait as the clocks turn and the links continue to change.',
      'Level the clocks',a=>'The angle gap is '+n(a.field,8)+' radians. The link gap moved from '+n(a.flatGap,5)+' to '+n(a.linkGap,5)+'. A photograph of the hands would miss it.'),
    tide(309,310,'probe','Ask one clock',
      'Turn only the centre clock a quarter turn in each pool. Each of the four neighbours is now pulled through just one link. Predict their first differences before time moves.',
      'Turn one hand',a=>'Both pools still agree to '+n(a.field,8)+' radians. Each prediction is the signed difference in the old link strength times 0.04. Which neighbour should answer most strongly?'),
    tide(310,311,'probe','Take exactly one step',
      'Compare the four predictions with what the simulation actually does. A clock farther away would have to hear the news through a neighbour first.',
      'Test the prediction',a=>'The largest reply was '+n(a.peak,8)+' radians. The largest prediction error was '+small(a.residual)+'. Beyond one link the gap was '+n(a.outside,9)+' radians.'),
    tide(311,658,'tracks','Could a newcomer feel it?',
      'Place an identical new swimmer in each pool. Neither sends a wake. The small graph measures distances too small to see at pool scale.',
      'Send two readers',a=>'The paths differ by '+n(a.distance,7)+' sites. A tiny effect of the old links can reach a new body. This says nothing yet about whether it helps the swimmer.')
  ]
};

export const walks=[first,scale,space,twist,matter,wake,memory,experience];
export function walkAt(id,index=0){
  const path=walks.find(t=>t.id===id);
  const stop=Number.isInteger(index)&&path?.items[index];
  if(!stop)throw Error('Choose a field trip and a stop from Explore.');
  return {path,stop,index};
}
export function walkURL({path,stop,index}){
  return urlOf(stop.scene)+'&path='+path.id+'&stop='+(index+1);
}
export function makeRecipe(stop,atEnd=false){
  const ins=byId.get(stop.scene),cursor=atEnd?stop.to:stop.from;
  if(stop.pair){
    const row=comparison(ins,DEFAULT_SEED,cursor);
    if(stop.view)row.view=stop.view;
    return row;
  }
  const preset=ins.presets?.[stop.preset];
  const trial=tapeFor(ins,{seed:preset?.seed??DEFAULT_SEED,cursor,
    events:stop.events??preset?.events,initial:{...preset?.params,...stop.initial}});
  const row={format:TRIAL_BUNDLE,view:stop.view||preset?.view,trial};
  // A second copy without B’s intervention. It uses the same seed and
  // cursor. This comparison belongs to the trip, not a prepared preset.
  if(stop.baseline)row.reference=tapeFor(ins,{seed:trial.seed,cursor});
  return row;
}
export function observation(stop,trials) {
  return stop.report(...trials.map(t=>t.read()));
}
export function walkingGuide(){
  return walks.map(({items, ...path})=>({...path,stops:items.map((stop,index)=>{
    const {scene,title,ask,verb,from,to}=stop;
    return {scene,title,ask,verb,from,to,url:walkURL({path,stop,index}),recipe:makeRecipe(stop,true)};
  })}));
}
