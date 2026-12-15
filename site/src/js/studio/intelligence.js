// One small, inspectable calculation per lesson. The miniature worlds,
// forecasts and matrices are teaching examples unless explicitly identified.
import {lesson as L} from './lesson.js';
const {log,log2,exp,cos,sin,sqrt,abs,atan,max,min,PI}=Math;
const rad=PI/180;
const bits=p=>p===0 ? 0 : -p*log2(p);
const entropy=p=>bits(p)+bits(1-p);

export default {
  information:[
    L(['Chance of gold',.03125,1,.03125,.5,.125],'Surprise in bits','-\\log_2 x','minus log base two of x',x=>-log2(x),3,
      'A lamp just flashed gold. Slide the chance you gave gold before you saw it. How much more surprising is the very same flash when gold is rare?',
      'What does halving any positive probability do to surprise?','Adds one bit','Doubles the number of bits',
      'One eighth is what remains after halving certainty three times. Each halving costs one bit because the logarithm turns multiplication into addition. A flash you assigned probability zero would have unbounded surprise.'),

    L(['Chance of blue',0,1,.01,.1,.5],'Mean surprise in bits','-x\\log_2 x-(1-x)\\log_2(1-x)','minus x log two of x minus one minus x times log two of one minus x',entropy,1,
      'Before the lamp flashes, you must allow for either blue or gold. Average the two possible surprises, giving the common flash more weight. At the ends, leave out the colour that cannot occur.',
      'If you exchange the names of the two colours, does the average change?','No, their weights trade places too','Yes, blue is always the surprise',
      'At one half each flash costs one bit. Half of one plus half of one gives one. A lamp stuck on either colour costs zero bits per flash once you know its rule. This average uncertainty is called entropy.'),

    L(['Chance of copying',0,1,.01,.5,0],'Shared information in bits','1-H_2(x)','one minus binary entropy of x',x=>1-entropy(x),1,
      'The first lamp is fair. Each time, a second lamp independently copies it with chance x and otherwise shows the opposite colour. Both lamps look fair alone. Reveal the first and measure how much uncertainty leaves the second.',
      'Which companion reveals as much as a perfect copy?','One that always inverts','One that flips its own fair coin',
      'The second lamp alone costs one bit. Once you know the first, the remaining uncertainty is the binary entropy of the copy decision. At zero copying the decision is certain, so subtract zero. Mutual information detects a reliable opposition too.'),

    L(['Forecast chance of blue',.05,.95,.01,.5,.2],'Excess bits per flash','-\\tfrac12\\log_2(4x(1-x))','minus half the base two logarithm of four x times one minus x',x=>-.5*log2(4*x*(1-x)),.321928094887,
      'A recorded strip contains five blue and five gold flashes. Give every position the same forecast. The graph measures the extra surprise per flash above the one bit obtained by forecasting the observed frequencies.',
      'Why do forecasts of one fifth and four fifths tie here?','The two colours occurred equally often','Any forecast and its opposite always tie',
      'Average the costs of one blue and one gold, then subtract one bit. At one fifth, four times the product of the two probabilities is 0.64. Its square root is 0.8, giving about 0.322 extra bits. This excess is divergence from the observed distribution to the forecast.'),

    L(['Temperature',.25,4,.05,2,1],'InfoNCE loss in bits','\\log_2(1+3^{1-1/x})','log base two of one plus three to the power one minus one over x',x=>log2(1+3**(1-1/x)),1,
      'Find the partner of a sound among four traces. Give its true partner a score of the natural logarithm of three. Each distractor scores zero. Divide by temperature before turning the scores into exponential weights.',
      'If all four scores were equal, could cooling the system identify the partner?','No, every share stays one quarter','Yes, cooling always finds a winner',
      'At temperature one the weights are three, one, one and one. The partner gets half the total, costing one bit. At equal scores the partner would get one quarter and cost two bits at every positive temperature.'),

    L(['Expected loss in bits',0,5,.1,3,1],'Information bound in bits','\\log_2 8-x','log base two of eight minus x',x=>3-x,2,
      'Hide the true partner in a uniformly chosen one of eight slots. Fill the other slots independently from the overall distribution of partners. Under this sampling rule, subtract the expected InfoNCE loss from the three bits needed to name a slot.',
      'What if each distractor is chosen for its resemblance to this particular cue?','The stated bound needs a new justification','The same bound automatically gets tighter',
      'At one bit of expected loss the lower bound is two bits of mutual information. The sampling rule matters. A negative bound is uninformative, and an average over a handful of deals is only an estimate of the expectation.'),

    L(['Eastward arrows out of eight',0,8,1,4,6],'Mean quadratic kernel','\\tfrac32+\\left(\\tfrac{x-4}{4}\\right)^2','three halves plus the square of x minus four divided by four',x=>1.5+((x-4)/4)**2,1.75,
      'Each arrow points either east or west. Give every ordered pair a score of one plus its dot product plus half its squared dot product. Include each arrow paired with itself. Can we average the scores without visiting all 64 pairs?',
      'With four arrows each way, which contribution vanishes?','The mean dot product','The mean squared dot product',
      'Six east and two west give a mean arrow of length one half. The mean dot product is its squared length, one quarter. Every squared dot product is one. Adding one, one quarter and one half gives 1.75. In higher dimensions the squared term comes from the sum of squared entries of the mean outer product.','bars'),

    L(['Same-way weight ratio',1,16,.25,1,4],'Log gap in thousandths','1000\\ln\\!\\frac{5x+4}{3\\sqrt[3]{(2x+1)^2(x+2)}}','a thousand times the natural log of the arithmetic mean divided by the geometric mean',
      x=>1000*(log((5*x+4)/3)-(2*log(2*x+1)+log(x+2))/3),17.372000379671,
      'Two arrows face east and one faces west. Scale opposite-way exponential weights to one and call the same-way weight x. Compare taking a log after averaging the three row sums with averaging their logs. Magnify the gap a thousand times.',
      'Does an exact identity for the quadratic kernel make the two log calculations identical?','No, the row sums can differ','Yes, averaging and logs always commute',
      'At four the two east rows each sum to nine, the west row to six. Their average is eight. Its natural log exceeds the mean of their logs by about 0.01737. Rearranging a quadratic exactly cannot supply the higher powers of an exponential or justify moving a log.'),
  ],

  transformers:[
    L(['Token ID',0,5,1,0,2],'First coordinate','(x\\bmod 3)-1','the remainder of x divided by three, minus one',x=>x%3-1,1,
      'Make a frozen table of six four-coordinate arrows. In row x put the first coordinate shown here, then one, its row ID and zero. Look up a token twice before adding any positional information.',
      'IDs two and five share a first coordinate. Do they have the same whole row?','No, their third coordinates differ','Yes, one coordinate identifies the row',
      'Dividing two by three leaves remainder two. Subtract one to get one. Repeating ID two retrieves the entire same row. The table is a deliberately small lookup example. An ordinary embedding table need not follow this arithmetic pattern.','bars'),

    L(['First coordinate',-3,3,.05,0,1],'Normalised coordinate','\\frac{x}{\\sqrt{x^2/2+3/4}}','x over the square root of half x squared plus three quarters',x=>x/sqrt(x*x/2+.75),.894427191,
      'Pass the four numbers x, minus x, one and minus one to LayerNorm. Their mean is zero. Use unit gains, zero shifts and a deliberately visible stabiliser of one quarter. Watch a copy of the first coordinate.',
      'Add seven to every input entry. Which stays unchanged?','The centred, normalised copy','The original running state',
      'The average squared deviation is half of x squared plus one half. Add one quarter before taking the square root. At one, divide one by the square root of 1.25. A common shift disappears when you subtract the new mean. The original row can still travel along the residual path.'),

    L(['First key coordinate',-4,4,.25,-2,2],'Scaled attention score','\\frac{2x-1+3}{\\sqrt{4}}','two x minus one plus three, divided by the square root of four',x=>(2*x-1+3)/2,3,
      'Freeze the three projections that produce queries, keys and values. Inspect one comparison. The query reads two, minus one, zero, one. The key reads x, one, one, three. The value waits to be carried later.',
      'Keep this query and key but replace the value. What happens to this score?','It stays put','It follows the new value',
      'Multiply matching coordinates and add. At two the products are four, minus one, zero and three. Divide their sum by two, the square root of the key dimension. The score of three is still waiting to be converted into a share.'),

    L(['Key position minus query position',-6,6,1,0,2],'Dot product after turning','\\cos(\\pi x/2)','cosine of pi times x over two',x=>cos(PI*x/2),-1,
      'Place a query and a key along the same unit arrow. In this plane the position rule turns either arrow by a quarter turn per place. Slide the gap between their places.',
      'Move both positions forward by three. What happens to their dot product?','Only the gap matters, so it stays put','It changes sign after three quarter turns',
      'A gap of two places makes half a turn and the arrows point opposite ways, giving minus one. A shared rotation preserves the dot product. Real rotary position schemes can use a different rate in each coordinate pair.','bars'),

    L(['First visible score',-5,5,.1,-2,0],'First attention share','\\frac{1}{1+e^{-x}}','one over one plus e to the negative x',x=>1/(1+exp(-x)),.5,
      'You are reading the second token. Two scores are visible, x and zero. A third score of five belongs to the future and is covered before normalisation. Watch the first token’s share.',
      'Would replacing the covered score with a thousand affect the visible shares?','No, it is excluded before the sum','Yes, it would take almost all the weight',
      'At zero the visible weights are one and one. The first share is one half. Subtracting the same maximum from both visible scores scales both exponential weights equally, leaving their shares unchanged. Giving a future score the number zero would still grant it weight.'),

    L(['Length of the running arrow',1,10,.25,2,4],'Turn in degrees','\\frac{180}{\\pi}\\arctan(3/x)','one hundred and eighty over pi times the inverse tangent of three over x',x=>atan(3/x)/rad,36.869897646,
      'The weighted values pass through an output projection. Hold its write fixed at three units north. Add that to a running arrow pointing east. Only the length of the original arrow changes.',
      'If both the original and the write double, does the turn shrink?','No, the ratio stays fixed','Yes, a longer original always turns less',
      'At length four the new arrow goes four east and three north. Its angle is about 36.87 degrees because the opposite side divided by the adjacent side is three quarters. The same write turns a shorter original further.'),

    L(['Projected input',-2,2,.05,0,1],'Updated row coordinate','\\tfrac12+2\\max(0,3x-1)','one half plus twice the larger of zero and three x minus one',x=>.5+2*max(0,3*x-1),4.5,
      'At one position, take a scalar feature x from a normalised row. A first map triples it and subtracts one. A rectifier clips negative values to zero. The second map doubles the result and adds it to a running coordinate of one half.',
      'Can this operation alone carry a new feature to the adjacent token?','No, each row is processed separately','Yes, the shared map mixes all rows',
      'At one, the hidden value is two. It survives the rectifier, doubles to four and raises the running coordinate to 4.5. Below one third the write vanishes. Sharing the same calculation across positions still leaves the inputs separate.'),

    L(['Observed token score',-3,5,.1,2,0],'Next-token loss in bits','\\log_2(1+5e^{-x})','log base two of one plus five times e to the negative x',x=>log2(1+5*exp(-x)),2.584962501,
      'Read the last normalised row through a frozen output matrix. Hold five token scores at zero. Move the score for the token that actually follows and measure how surprising that token is.',
      'Change the final input token and rerun the causal block. Which predictions must agree with the old run?','Every strictly earlier row','Only the very last row',
      'At zero all six scores tie. The observed token receives one sixth of the mass and costs about 2.585 bits. Earlier positions cannot see the changed input through a causal mask. This checks the direction of information flow. Predictive quality needs fresh text.'),
  ],

  zeronn:[
    L(['Window radius in places',0,6,1,1,2],'Moon and tide pairs','2([x\\geq1]+[x\\geq2]+[x\\geq4])','two times the count of thresholds reached among one, two and four',
      x=>2*(Number(x>=1)+Number(x>=2)+Number(x>=4)),4,
      'Lay out the seven words “tide rain moon tide moon rain tide”. Connect a moon to each tide within the chosen number of places, in either direction. Count each meeting once. A bracket scores one when its condition holds.',
      'If we reorder the words without changing their counts, what can change?','The short-range links','The total number of moons',
      'The moons occupy places three and five. The distances to tides are two, one and four for one moon and four, one and two for the other. Radius two captures four meetings. At full width every moon meets every tide and this count loses the local order.','bars'),

    L(['Northward pull',-2,2,.05,0,.75],'North component after settling one step','\\frac{x}{\\sqrt{1+x^2}}','x divided by the square root of one plus x squared',x=>x/Math.hypot(1,x),.6,
      'A word points one unit east. Its neighbours pull two units east and x north. Subtract the part along the word itself. Add the remaining sideways pull for one unit of time, then bring the arrow back to unit length.',
      'Double only the eastward pull. What happens after the tangent projection?','The sideways step is unchanged','The final arrow turns twice as far',
      'The dot product with the original arrow is two. Removing two east leaves only the northward component. At three quarters, the tentative arrow has length 1.25. Divide its height by that length to get 0.6. This is one projected step with renormalisation.'),

    L(['Arrows pointing east',0,10,1,10,5],'Effective directions','\\frac{100}{x^2+(10-x)^2}','one hundred over x squared plus the square of ten minus x',x=>100/(x*x+(10-x)**2),2,
      'Put ten unit arrows along two perpendicular axes. Choose how many point east and put the rest north. The participation ratio estimates how many directions share the space.',
      'If half the eastward arrows are reversed to face west, what happens to this count?','It stays the same','West adds a third independent axis',
      'The mean outer product has two diagonal entries, the fractions pointing along the two axes. Square them, add and take the reciprocal. At five each, two quarters add to a half, giving two effective directions. An arrow and its reverse have the same outer product.','bars'),

    L(['Power on effective dimension',0,1.5,.05,0,1],'Change in capital','0.6\\,4^x-0.9\\,2^x','zero point six times four to x minus zero point nine times two to x',x=>.6*4**x-.9*2**x,.6,
      'A proposed step lowers positive agreement from 0.9 to 0.6 while spreading the map from two effective directions to four. Score each state by multiplying agreement by effective dimension raised to your chosen power.',
      'If a step lowers the score you chose, what is a sensible first test?','Try a shorter step at the same power','Change the power until the step wins',
      'At power one, the new score is 2.4 and the old score is 1.8. At power zero, agreement alone wins and the change is negative. These are supplied measurements to compare two objectives. A numerical ascent method must check its actual steps.'),

    L(['Residual landmark turn in degrees',0,90,1,10,60],'Landmark displacement','2\\sin(\\pi x/360)','twice the sine of half the angle in radians',x=>2*sin(rad*x/2),1,
      'Insert a new word into a map. Use reference landmarks to undo a common rotation. Now focus on one old unit arrow and vary the turn left over. The graph measures the straight distance between its old and new tips.',
      'The new word moves a long way while every established arrow stays still. What does that tell you?','The old landmarks were preserved in this test','The old map must have deformed by the same amount',
      'The two tips and the centre form an isosceles triangle. Split it down the middle. At 60 degrees each half has width one half, giving a chord of one. A fixed map is a useful baseline. A live insertion must measure old movement separately from new movement.'),

    L(['Held-out direction in degrees',0,90,1,70,45],'Partner lead','\\cos(\\pi x/180)-\\sin(\\pi x/180)','cosine of the angle minus sine of the angle',x=>cos(rad*x)-sin(rad*x),0,
      'Align an oscillator map with a frozen model on example passages. Leave a new passage out of every fit. In this two-dimensional test, its intended partner points east and a rival north. Turn the mapped query between them.',
      'Would using this test pair to choose the rotation still measure an unseen match?','No, its answer helped fit the map','Yes, a rotation preserves length',
      'The two dot products are the horizontal and vertical shadows. At 45 degrees they tie. On the north side the rival wins. Fitting the frame on separate examples keeps a correct match from being built into the alignment.'),

    L(['Hits among 40 passages',0,40,1,24,30],'Gain in percentage points','100(x-25)/40','one hundred times x minus twenty-five, all divided by forty',x=>100*(x-25)/40,12.5,
      'Compare two illustrative runs on the same 40 unseen passages. The smaller map retrieves 25 partners. Increase the number of coordinates at a fixed text budget and slide the possible result for the larger map.',
      'If you also doubled the text, could you assign the whole change to dimension?','No, vary one axis at a time','Yes, more coordinates explain every gain',
      'Thirty hits add five over the reference. Five divided by forty gives a gain of 12.5 percentage points. To look for scaling, compare several sizes and text budgets across repeated starts. One pair of hypothetical runs cannot establish a law.','bars'),

    L(['Change in target log odds',-3,3,.1,0,1],'Log probability gain in nats','\\ln 2-\\ln(1+e^{-x})','natural log of two minus natural log of one plus e to the negative x',x=>log(2)-Math.log1p(exp(-x)),.379885493,
      'A frozen reader gives equal odds to two continuations. Map a direction into one layer and measure how far the log odds move towards a target you chose in advance. Convert that movement to a change in the target’s log probability.',
      'Which comparison tests whether the direction matters beyond the size of the push?','A shuffled direction of equal length','A second copy of the very same push',
      'At one, the target probability rises from one half to about 0.731. The natural log of their ratio is about 0.380. The horizontal axis supplies a possible effect. A real steering experiment also needs unrelated donors, opposing directions and untouched examples.'),
  ],

  foldcore:[
    L(['Turn in degrees',0,180,1,0,60],'Distance between endings','6\\sin(\\pi x/360)','six times the sine of half the angle in radians',x=>6*sin(rad*x/2),3,
      'From the origin, travel three units east and then rotate the page. On a second page, rotate first and then travel three units due east in the room. Compare the two endpoints.',
      'If the record keeps only a count of turns and steps, what can disappear?','The order that selected the endpoint','The length of every step automatically',
      'Both endpoints lie on a circle of radius three. At 60 degrees their chord is three units, the third side of an equilateral triangle. The turn moves an existing offset, whereas a turn at the origin leaves the starting point fixed.'),

    L(['Northward injection',-4,4,.25,0,2],'Final east coordinate','-(1+x)','negative of one plus x',x=>-(1+x),-3,
      'Start at one east and one north. Before a quarter turn anticlockwise, shift two east and x north. Store the same operation as a turn followed by an offset. What east coordinate comes out?',
      'Which offset belongs in a packet applied after the turn?','The injection turned once','The injection in its original direction',
      'A quarter turn takes the old north coordinate to its negative on the east axis. At two, the combined height is three and the ending east coordinate is minus three. Turning the original point gives minus one east. The stored offset contributes the other minus two.'),

    L(['Newer turn in degrees',0,180,1,0,90],'Combined east offset','5+3\\cos(\\pi x/180)-4\\sin(\\pi x/180)','five plus three cosine of the turn minus four sine of the turn',x=>5+3*cos(rad*x)-4*sin(rad*x),1,
      'The older packet leaves an offset of three east and four north. The newer packet turns what it receives and then adds five east and one south. Watch only the east coordinate of their combined offset.',
      'Which displacement must pass through the newer rotation?','The older offset','The newer offset after it has been added',
      'At a quarter turn, three east and four north become four west and three north. Adding five east leaves one east. Simply adding the original east offsets would give eight. The combined rotation also follows chronological order.'),

    L(['Starting east coordinate',-4,7,.25,1,6],'Final east coordinate','-(x+2)+4+3','negate x plus two, then add four and three',x=>-(x+2)+4+3,-1,
      'Move two east. On the next page turn halfway round the origin and add four east. On the last page add three east. Try folding the last two pages together before the first arrives.',
      'Which edit is guaranteed to preserve this combined action?','Move a page break without moving a step','Exchange the first and last pages',
      'Starting at six, direct replay gives eight, then minus four, then minus one. Combining the last two pages gives a half turn followed by seven east. Applied to eight it still gives minus one. An empty operation uses the identity turn and zero shift.'),

    L(['Compass mismatch in degrees',-90,90,1,0,30],'Spurious north coordinate','-\\sin(\\pi x/180)','minus the sine of the compass mismatch',x=>-sin(rad*x),-.5,
      'Two pages should pass an eastward unit arrow unchanged. The first writes in the original axes. The next mistakenly undoes a frame rotation of x degrees. Compare the resulting north coordinate with the expected zero.',
      'Rotate the shared frame consistently on both pages. What remains at the join?','The two frame changes cancel','A turn of twice the frame angle',
      'Undoing a 30 degree turn sends east half a unit south. A matched join would first turn the coordinates by 30 degrees and then undo that change. Each page must also express its offset in its outgoing frame.'),

    L(['Outward distance',0,10,.25,1,4],'Hidden path length','2x','twice x',x=>2*x,8,
      'Insert an excursion into a route. Travel x units north and immediately return by the same distance. The combined packet acts on every starting point exactly as it would without this detour.',
      'Can the combined action answer whether you visited the far point?','No, keep the intermediate record','Yes, reverse the identity packet',
      'Four units out and four back add eight units of travel. Their offsets sum to zero. Even exact equality of the final action on every input cannot distinguish that visit from no excursion at all.'),

    L(['Required pages found',2,8,1,4,7],'Unanswered queries','(8-x)+2','eight minus x, then add two',x=>8-x+2,3,
      'Eight questions each need a different page from cold storage. An index finds the required page for some questions. On exactly two of those successful lookups the reader still fails to answer.',
      'If the index finds every required page, what remains to fix?','Two failures after retrieval','Nothing, perfect retrieval guarantees answers',
      'At seven pages found, one question failed before reading and two failed after reading. Those groups do not overlap. Record them separately, along with how many pages you opened and how many bytes the index itself used.','bars'),

    L(['Decoded pages',1,16,1,2,6],'Remaining error allowance','0.12-0.015x','zero point one two minus zero point zero one five times x',x=>.12-.015*x,.03,
      'Suppose every decoded page action changes the correct output by at most 0.015 on the states it will receive. Exact page rotations preserve lengths. The final point begins 0.12 units from a decision boundary.',
      'Does a missing offset count as a verified zero offset?','No, its error has no given bound','Yes, an empty field proves zero',
      'Six possible errors add to at most 0.09 by the triangle inequality, leaving 0.03. At eight pages the strict safety margin runs out. That ends the guarantee and leaves the actual outcome open. Check page order, frames and offsets before applying any bound.','bars'),
  ],

  organism:[
    L(['Pairs solved in both directions',0,12,1,0,6],'Correct actions out of 24','12+x','twelve plus x',x=>12+x,18,
      'In twelve little worlds, take two routes to the same fork. The cue at the fork always looks identical. One route needs left and the other right. In each unsolved pair the body always goes left. Language is disconnected and the route label stays outside.',
      'If the body always turns left, how many complete pairs does it solve?','Zero','Six',
      'A fixed left turn gets one action right per pair. Solving both directions adds one correct action for each newly solved pair. At six complete pairs there are eighteen correct actions. Scoring complete pairs exposes the shortcut hidden in the action total.','bars'),

    L(['Assumed link strength',0,1.6,.05,.3,.8],'Absolute error in recovered drive','|0.6-0.5x-0.2|','absolute value of zero point six minus half x minus zero point two',x=>abs(.6-.5*x-.2),0,
      'In a single measured direction the pulsed clock moves at 0.6. Its untouched twin moves at 0.4, leaving an external drive of 0.2. Try predicting the internal contribution instead, using a known sine gap of one half and a link strength that may be out of date.',
      'If the link has changed since yesterday, what can an old estimate mistake for a signal?','The body’s own changing pull','Only measurement noise',
      'A live link of 0.8 contributes 0.4. Subtract it from 0.6 and the recovered drive agrees with the twin. The graph is a scalar check. Recovering a spatial direction calls for several observations and a prediction at a site left out of the estimate.'),

    L(['Query error bound',0,.25,.01,0,.16],'Guaranteed lead','0.4-2(0.04+x)','zero point four minus twice the sum of zero point zero four and x',x=>.4-2*(.04+x),0,
      'Two remembered visits share a cue. Compare their distances to the trace just before it arrives. The winner is closer by 0.4. Each saved trace may be misplaced by 0.04 and the returning trace by x, all in the same frame and time convention.',
      'At exactly zero guaranteed lead, can this bound certify a unique visit?','No, a tie has not been ruled out','Yes, a nonnegative margin guarantees a winner',
      'A distance can change by the sum of its two endpoint errors. In the worst case the winning distance grows while the other shrinks. At 0.16 the possible loss is twice 0.20. Withhold the choice until there is a strict lead. A later successor cannot help identify the earlier trace.'),

    L(['Middle link margin',-.4,.6,.05,-.2,.4],'Weakest route margin','\\min(0.3,x,0.2)','the smallest of zero point three, x and zero point two',x=>min(.3,x,.2),.2,
      'A memory points to a visit, then an episode, then a possible action. Give each handover a signed margin above its evidence threshold. A simple gate requires all three margins to be positive and the endpoint to be a current terminal.',
      'The middle handover is contradicted. Can an old shortcut past it certify this route?','No, that step still needs current support','Yes, a strong endpoint covers every step',
      'With 0.4 in the middle the last link is weakest at 0.2. Raising the middle margin further cannot help. Cut it, restore it with the correct handover and compare with a swapped one. Even positive margins cannot by themselves establish a missing terminal.'),

    L(['Current event number',1,10,1,4,7],'Support from the cited visit','\\begin{cases}1&x<6\\\\0&x\\geq6\\end{cases}','one before event six and zero from event six onwards',x=>x<6?1:0,0,
      'A decision at event one cites a visit. At event six that visit is withdrawn. The archive keeps the original observation. Slide the present event to see whether the cited visit remains available to support a fresh action.',
      'What if an unrelated visit were withdrawn instead?','Recompute from the still-valid evidence','Reuse the old decision without checking',
      'By event seven the cited visit contributes zero current support. A historical question can still ask what was recorded at event four. If a different visit changes, the old decision may be stale even when a newly checked decision reaches the same answer.','bars'),

    L(['Correct after living quiet',0,8,1,5,8],'Gain over frozen quiet','x-6','x minus six',x=>x-6,2,
      'Fork the same ten trials into equal quiet intervals. With consolidation frozen, six choices are correct. In the adaptive branch two are refusals. Vary how many of its remaining eight choices are correct. Use the same living query rule afterwards.',
      'Could the two refusals be counted as two correct choices?','No, retain a separate refusal count','Yes, any avoided mistake is correct',
      'At eight correct, the adaptive branch has no wrong choices, two refusals and a gain of two over six. These are illustrative counts. To isolate the cause, also compare immediate recall and replay, count memory reads and check that observing a branch leaves its state untouched.','bars'),

    L(['Developed reader, pairs correct',0,36,1,24,13],'Lead over the birth reader','x-13','x minus thirteen',x=>x-13,0,
      'In the first block of DO-12, a body at birth recovered 13 of 36 paired histories from the same incomplete record given to a developed body. Hold that writer fixed. Slide a hypothetical score for the developed reader to the recorded one.',
      'If you change only the writer while keeping the reader fixed, what are you testing?','Whether the record improved','Whether the reader developed',
      'The preliminary result was a tie at thirteen, including which pairs succeeded. The second block tied at eleven. Both missed the required twenty-four. Giving the readers the same record isolated a reading comparison. The three cue positions within each world are dependent.','bars'),

    L(['New choices corrected',0,8,1,1,5],'Net change in successes','x-2','x minus two',x=>x-2,3,
      'A body acts, receives an independent observation of the consequence and stores it. After a restart it revisits the cues. Out of eight earlier misses, vary how many now succeed. Two previously successful skills have also been lost.',
      'Does a positive net score prove that every old skill survived?','No, new gains can hide regressions','Yes, the total rules out any loss',
      'Five corrected choices minus two lost skills gives a net gain of three. Keep the two losses visible. Compare a branch without the returned observation, link each observation to its action and check unfamiliar cues separately. An action copied into memory is no independent evidence of its success.','bars'),
  ],
};
