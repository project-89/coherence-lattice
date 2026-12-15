// Degree sliders are for reading a dial. All angular velocities and
// derivatives of phase in the equations use radians as their unit.
import {lesson as L} from './lesson.js';
import {R0,bessel_I0} from '../common.js';

const {PI,abs,atan2,cos,log,max,sin}=Math;
const d=PI/180;
const q=R0(1);
const spokes=[.12,.18,.28,.40];
// Suppress trigonometric roundoff at exact crossings on the degree grid.
const clean=z=>abs(z)<1e-14?0:z;

// Check values are independent evaluations, including high-precision
// I₁ / I₀ ratios for the response used by the substrate's local link law.
export default {
  oscillators:[
    L(['Hand B in degrees',0,359,1,350,10],'Raw difference in degrees','x-350','x minus three hundred and fifty',
      x=>x-350,-340,
      'Two clock hands share a dial marked from 0° to 359°. Leave A at 350°. Slide B past the top by taking it from 359° back to 0°. The graph shows the two labels subtracted before wrapping.',
      'With B at 10°, turn both hands forward by 20°. What happens to the short gap?',
      'It stays at 20°','It grows by a whole turn',
      'At 10° the subtraction gives −340°. Add 360° to read the same turn as 20° forwards. After the common turn the labels are 10° and 30°, so the subtraction now gives 20° directly. To tell who has gained a lap you also need a count of turns.'),

    L(['Turns per second',.5,5,.1,1,2],'Time between crests in seconds','\\frac{1}{4x}','one divided by four times x',
      x=>1/(4*x),.125,
      'A pen traces the height of a circling dot. A second dot leads by a quarter turn. On the paper the two crests are separated by the time it takes the trailing dot to travel that quarter circle.',
      'Double both speeds while keeping the same angular lead. Which gap halves?',
      'The time between crests','The angle between dots',
      'At two turns a second one lap takes half a second. Divide by four to get 0.125 seconds between the crests. The trailing dot still has a quarter turn to travel to reach the leader’s current position. The new speed changes how long that takes.'),

    L(['Second tone in hertz',214,226,.5,220,222],'Beats per second','|x-220|','absolute value of x minus two hundred and twenty',
      x=>abs(x-220),2,
      'Imagine two equal sine waves starting together. One completes 220 cycles each second. When one wave gains half a cycle, the waves cancel for an instant. A full cycle brings their crests back together.',
      'Which lower tone makes the same beat rate with 220 hertz as 222 does?',
      '218 hertz','219 hertz',
      'The faster tone at 222 gains two laps per second. At 218 the other tone gains those same two laps. Each lap gives one swell in loudness. At equal frequencies the waves keep their relative phase and the beating stops.'),

    L(['Position on the circle in degrees',0,360,1,0,90],'Change of angle in radians',
      '-\\arctan\\!\\left(\\frac{\\sin(x^\\circ)}{5+\\cos(x^\\circ)}\\right)',
      'negative arctangent of sine of the angle divided by five plus cosine of the angle',
      x=>clean(atan2(-sin(x*d),5+cos(x*d))),-.1973955598498808,
      'A dot travels anticlockwise around a circle of radius one, starting on the right. Push it one fifth of a radius to the right. Draw a fresh ray from the centre to its new position. How far has the ray turned?',
      'At the very bottom, which way does this same push turn the ray?',
      'Anticlockwise','Clockwise',
      'At the top the ray tips clockwise by about 0.197 radians. At the bottom it tips the other way. Resolve the push along the old radius and along its tangent. The new tangent component divided by the new radial one gives the tangent of the change. On the horizontal diameter only the length changes.'),

    L(['Gap from A to B in degrees',0,360,1,0,30],'Gap speed in radians per second','1-2\\sin(x^\\circ)','one minus twice the sine of the gap',
      x=>clean(1-2*sin(x*d)),0,
      'On their own B gains one radian per second on A. Give each clock the same attraction to its neighbour with strength one. In this fixed-link control, watch how the speed of B relative to A depends on their gap.',
      'If only B responds and A keeps its free speed, what happens to the factor two?',
      'It becomes one','It stays two',
      'At 30° the sine is one half. B slows by a half and A speeds up by a half. Subtracting their speeds removes the entire lead of one radian per second. With a one-way pull only one correction survives.'),

    L(['Free speed difference in radians per second',0,3,.05,1,2.5],'Spare correction in radians per second','2-x','two minus x',
      x=>2-x,-.5,
      'Keep both link strengths at one as a control. Each clock can change speed by at most one radian per second. Compare their combined correction at a quarter turn with the difference in their free speeds.',
      'At a free speed difference of exactly two, how many distinct gaps can hold still in one turn?',
      'One, at a quarter turn','Two, on either side of a quarter turn',
      'The correction is twice the sine of the gap. A horizontal line just below its peak cuts the curve twice. At the peak it touches once. At 2.5 even the strongest correction falls short by 0.5, so the gap keeps advancing.'),

    L(['Gap in degrees',0,180,1,30,150],'Slope of gap speed per radian','-2\\cos(x^\\circ)','negative two times the cosine of the gap',
      x=>clean(-2*cos(x*d)),1.7320508075688772,
      'Return to the fixed-link pair with a free speed difference of one. Both 30° and 150° give zero gap speed. Look at the slope there. A small positive nudge sends the gap back if the speed turns negative.',
      'Which stationary gap recovers from a small nudge in either direction?',
      '30°','150°',
      'Differentiate one minus twice the sine with respect to the gap in radians. At 150° the slope is positive, so a nudge grows. At 30° it is negative and a nudge shrinks. The pulls cancel when we add the two speeds, so a locked pair shares the average free speed.'),

    L(['Turns round the ring',-5,5,1,0,1],'Neighbour agreement','\\cos(\\pi x/6)','cosine of pi times x divided by six',
      x=>clean(cos(PI*x/6)),.8660254037844386,
      'Give twelve identical clocks two equal fixed links each, one to each neighbour. In this control, spread a whole number of turns evenly around the ring. A turn counts how far the hand directions wind as you walk once round.',
      'Reverse the winding from one turn to minus one. What changes?',
      'The order of the phases','The neighbour agreement',
      'One turn gives 30° per link and agreement about 0.866. Reversing the gap preserves its cosine. On each clock the sine pulls from left and right cancel. All the clocks can keep the same speed even with different phases. This calculation alone says nothing about recovery from a disturbance.',
      'bars'),

    L(['Nudge at the centre in degrees',0,180,1,0,30],'Neighbours over the threshold',
      '\\sum_{k\\in S}\\mathbf{1}\\!\\left[k\\sin(x^\\circ)\\ge 0.1\\right]',
      'count the strengths k in S whose product with the sine of the nudge reaches a tenth',
      x=>spokes.filter(k=>k*sin(d*x)>=.1).length,2,
      'Copy five aligned clocks. Nudge only the centre of one copy. Take one simultaneous Euler step of length one with the same additive noise in both copies. The four starting link strengths in S are 0.12, 0.18, 0.28 and 0.40. Count neighbours whose angles differ between copies by at least 0.1 radians.',
      'Why might even a zero nudge give apparent hits if the two copies draw independent noise?',
      'The disturbances no longer cancel','Zero angle now produces a sine pull',
      'At 30° the four excess changes are 0.06, 0.09, 0.14 and 0.20 radians. Only the last two qualify. Each indicator in the sum contributes one for a hit. An exactly opposite nudge also gives zero sine pull on this first step. A later spread would need its own measurement.',
      'steps')
  ],

  capital:[
    L(['Gap between arrows in degrees',0,180,1,0,120],'Signed shadow','\\cos(x^\\circ)','cosine of the angle in degrees',
      x=>clean(cos(d*x)),-.5,
      'Lay two unit arrows tail to tail. Draw a line through the first arrow and drop a perpendicular from the second tip onto that line. Measure from the common tail, with a minus sign behind it.',
      'At a quarter turn the shadow vanishes. What happened to the second arrow?',
      'It still has length one','Its length has fallen to zero',
      'The signed projection is the dot product with the first unit arrow. At 120° it points backwards with length one half. Facing the same way gives one, facing opposite ways gives minus one. A zero shadow means the two directions are perpendicular.'),

    L(['Last link’s cosine',-1,1,.05,1,-1],'Local agreement','\\max\\!\\left(0,\\frac{2+x}{3}\\right)','the larger of zero and two plus x divided by three',
      x=>max(0,(2+x)/3),.3333333333333333,
      'Four clocks sit in a line. The first three point east, so the first two links each score one. Turn the last clock. In this definition we average the three signed scores and then keep the positive part.',
      'With the last hand pointing west, what would clipping each link before averaging give?',
      'Two thirds','One third',
      'The last link contributes minus one, cancelling one of the matching links. Divide the surviving one by three. Clipping first would replace minus one with zero, leaving two positive links. The order of operations changes what opposition costs.'),

    L(['West-facing hands out of eight',0,8,1,0,4],'Circular diversity','1-\\frac{|8-2x|}{8}','one minus the absolute value of eight minus twice x divided by eight',
      x=>1-abs(8-2*x)/8,1,
      'Start with eight unit hands pointing east. Turn some to face west. Add all eight arrows and divide by eight to get their mean. Subtract the length of that mean from one.',
      'If you space the eight hands equally round the whole circle, how does diversity compare with the four–four split?',
      'It stays at one','It rises above one',
      'Turning one hand removes one eastward unit and adds one westward unit. At four westward hands the total is zero. Equally spaced hands cancel in opposite pairs too. A vanishing mean cannot tell those two pictures apart.',
      'bars'),

    L(['Groups of east-facing hands',1,4,1,1,4],'Local agreement','\\max(0,1-x/2)','the larger of zero and one minus half of x',
      x=>max(0,1-x/2),0,
      'Seat four east-facing and four west-facing hands around a ring. Start with one unbroken group of each. Split the east-facing hands into more groups, each separated from the next by at least one west-facing hand.',
      'Does alternating east and west change the length of the mean arrow?',
      'No, it stays zero','Yes, it becomes one',
      'Each east-facing group creates two boundaries. Each boundary switches a link from plus one to minus one. One group gives six matches and two oppositions, an average of one half. Four groups give eight oppositions, clipped to zero after averaging. The collection of hands is unchanged.',
      'bars'),

    L(['Fraction of the change',0,1,.02,0,1],'Circular capital','(0.6+0.3x)(0.8-0.6x)','zero point six plus zero point three x, times zero point eight minus zero point six x',
      x=>(.6+.3*x)*(.8-.6*x),.18,
      'Picture a rectangle whose width is local agreement and whose height is circular diversity. Slide between two hypothetical readings. The width grows from 0.6 to 0.9 while the height falls from 0.8 to 0.2.',
      'Could perfect agreement rescue the area if diversity fell all the way to zero?',
      'No, the area would vanish','Yes, agreement would supply the whole score',
      'The first area is 0.48. At the far end the width is one and a half times as large, but only a quarter of the height remains. Their product falls to 0.18. These are example readings. A dynamical law would have to tell us which path an actual network takes.'),

    L(['Direction of the measuring axis in degrees',0,180,1,0,90],'Mean squared projection','\\cos^2(x^\\circ)','square of the cosine of the axis angle',
      x=>clean(cos(d*x))**2,0,
      'Equal numbers of arrows point east and west. Turn a measuring axis from east towards north. Project every arrow onto it, square each projection, then average. Squaring lets the two opposite ends of an axis contribute together.',
      'For an equal mix of north, south, east and west, what would this graph look like?',
      'A flat line at one half','The same curve with a higher peak',
      'At 90° the east–west set casts no shadow. For the four-direction set half the arrows contribute cosine squared and half contribute sine squared. Their average is always one half. Both sets have zero mean, yet a turning ruler can tell them apart.'),

    L(['Share of weight on the horizontal axis',0,1,.02,1,.5],'Participation ratio','\\frac{1}{x^2+(1-x)^2}','one divided by the sum of x squared and the square of one minus x',
      x=>1/(x*x+(1-x)**2),2,
      'Split unit arrows between two perpendicular axes. Signs may differ. Average the tables formed by multiplying each arrow’s coordinates in pairs. Here only the diagonal entries survive. They are the two shares of weight.',
      'Rotate the whole picture through 45°. Does the participation ratio change?',
      'No, the sum of all squared entries is unchanged','Yes, it must become two',
      'Square every entry of the mean table, add and take the reciprocal. Equal shares give one divided by a half, or two. A single occupied axis gives one. In a rotated picture include both off-diagonal entries too. This sum of squares is the squared Frobenius norm, invariant under a common rotation.'),

    L(['Power given to participation',0,1,.05,0,1],'Participation-weighted capital','3\\cdot 2^x','three times two raised to x',
      x=>3*2**x,6,
      'Put two east-facing hands beside two north-facing hands. Give the east pair weight one and the north pair weight two. Join the groups with one more link of weight one. Keep those weights fixed for this comparison. The weighted dot products add to three and participation is two.',
      'If every hand turned east, which of the two capital scores would vanish?',
      'Circular capital','Participation-weighted capital',
      'The perpendicular link adds zero until all hands agree. With power one the two-axis picture scores six. In unison every link contributes, giving four, and participation falls to one. One raised to any of these powers stays one. Circular diversity in unison is zero, so its product vanishes.')
  ],

  clr:[
    L(['Strength of the adaptive link',0,2,.05,.5,1.5],'Extra pull on the trailing hand','x-0.5','x minus one half',
      x=>x-.5,1,
      'Two pairs show the same quarter-turn gap. One link has been adapting as the hands move. The other is a fixed control of strength 0.5. Slide through possible strengths of the adaptive link and compare the pulls on the two trailing hands.',
      'If the gap shrinks to zero in both pairs, what can the instantaneous pull tell you about their link strengths?',
      'It cannot distinguish them','The stronger link must still pull harder',
      'Pull is link strength times the sine of the gap. At a quarter turn the sine is one, so strength 1.5 gives one extra unit of pull. At zero the sine vanishes for either strength. An adaptive link can carry a trace of earlier interactions even when a snapshot of the hands looks identical.'),

    L(['Strength K',0,6,.1,0,2],'Circular response','R_0(x)=\\frac{I_1(x)}{I_0(x)}','R nought of x, the ratio of modified Bessel functions I one and I nought',
      x=>R0(x),.697774657964008,
      'Imagine every possible gap on a dial. Give each a weight by taking the exponential of K times its cosine. The response R₀ is the weighted mean cosine. Turn K up and gaps near zero get a larger share of the weight.',
      'If every weight is doubled together, what happens to the response?',
      'It stays the same','It doubles',
      'I₀ is the mean weight around the circle. I₁ is the mean of weight times cosine. Their ratio gives about 0.698 at K equal to two. A common factor cancels in that ratio. At zero the weights are equal, so opposite marks cancel and the response is zero.'),

    L(['Strength K',0,3,.05,.5,2],'Rate of link change','0.8R_0(x)-x/3','zero point eight times R nought of x minus one third of x',
      x=>.8*R0(x)-x/3,-.1084469402954603,
      'Try the local part of the coherence learning rule, CLR. Hold the observed cosine at 0.8 and the adaptation rate at one. Take the cost parameter r to be six. The reward is the cosine times the response. The cost in the update is twice the strength divided by r.',
      'The hands still agree positively at strength two. Which way does this link move?',
      'It shrinks','It must grow',
      'At two the response is about 0.698. Multiply by 0.8 for a reward near 0.558. Subtract the cost of two thirds and the rate is about −0.108. Positive agreement helps a link, but maintenance can still cost more than the reward.'),

    L(['Cost parameter r',2,10,.1,4,5],'Growth slope at zero strength','0.4-2/x','zero point four minus two divided by x',
      x=>.4-2/x,0,
      'Zoom in on a very weak link. Keep agreement at 0.8 and the adaptation rate at one. Near zero the response grows with slope one half, so the reward starts with slope 0.4. Compare that slope with the cost slope as r changes.',
      'At the point where these slopes match, do the slopes alone decide whether another crossing exists?',
      'No, the rest of the curve matters','Yes, equal slopes rule out any other crossing',
      'At r equal to five both slopes are 0.4. With agreement c the growth slope is c divided by two minus two divided by r. Multiply by twice the positive r to see when it is positive. The product of r and c must exceed four. Exactly zero strength still has zero rate.'),

    L(['Positive strength K',.05,5,.05,4,1],'Response per unit strength','\\frac{R_0(x)}{x}','R nought of x divided by x',
      x=>R0(x)/x,.4463899658965345,
      'For perfect agreement and r equal to six, a positive link holds steady where this curve meets one third. Trace it from left to right. At very small positive strength it approaches one half.',
      'If the cost line is raised to exactly one half, how many positive crossings remain?',
      'None','One at a very small positive strength',
      'At one the ratio is about 0.446. At four it is about 0.216. The crossing of one third is near 2.17. The circular ratio decreases strictly from its limit of one half towards zero. This property, beyond what a plot can establish, gives uniqueness. Dividing by strength leaves out the separate solution at zero.'),

    L(['Strength K',0,4,.05,0,2],'Fixed-gap potential','\\frac{x^2}{6}-\\ln I_0(x)','x squared over six minus the natural logarithm of I nought of x',
      x=>x*x/6-log(bessel_I0(x)),-.1573268748162896,
      'Keep perfect agreement and r equal to six. Give a bead a height whose slope is the maintenance term minus the reward. Release the bead and let it move downhill at a speed set by the steepness.',
      'Just to the right of the minimum near 2.17, which way does the link move?',
      'Towards smaller strength','Towards larger strength',
      'The area under the cost line is the strength squared divided by six. The area under R₀ is the logarithm of I₀, since the derivative of I₀ is I₁. At strength two the difference is about −0.157. The update is the negative slope of this curve. Once the hands move, the curve itself can change.'),

    L(['Starting strength K',.06,2.06,.02,.06,1.5],'Initial gap speed in radians per second','1.2-2x\\sin(0.4)','one point two minus twice x times sine of zero point four radians',
      x=>1.2-2*x*sin(.4),.03174497307404853,
      'Let both the hands and their link move. Each pair starts 0.4 radians apart with a free speed difference of 1.2 radians per second. Use r equal to 5.9 and adaptation rate one. Read the gap speed at the instant of release.',
      'If the initial gap speed is exactly zero while the link is growing, has the pair reached equilibrium?',
      'No, the next pull will change','Yes, one stationary gap is enough',
      'At strength 1.5 the two pulls remove about 1.168 radians per second. The gap still opens slowly. The local link rule with the cosine of 0.4 gives a positive link rate near 0.041. Both rates must vanish for an equilibrium in gap and strength. One instant cannot predict the final state.'),

    L(['Strength left after damage',0,.5,.01,0,.1],'Extra growth rate from a reminder','0.9R_0(x)','zero point nine times R nought of x',
      x=>.9*R0(x),.04494384358914503,
      'Damage the same link in two copies of a striped pattern. In one copy a reminder brings its neighbours to agreement 0.9. In the other their cosine stays at zero. Compare the local link rates at the same remaining strength, with equal costs and unit adaptation rates.',
      'Can a perfect reminder alone revive an exactly severed link under this local rule?',
      'No, both terms vanish there','Yes, agreement always restarts a link',
      'Subtract the rates and the equal maintenance terms cancel. At 0.1 the reminder adds about 0.045 to the growth rate. At zero both R₀ and the cost are zero in each copy. An extra rate on one link also tells us little about whether the whole pattern returns.'),

    L(['Strength of the extra signal',0,1,.02,0,.6],'Correction on the missing bridge','2x/3','two thirds of x',
      x=>2*x/3,.4,
      'Take two disconnected pairs of sites and keep a record of their missing bridge. Colour one pair −0.5 and the other +0.5. This balanced pattern is constant on each component. Across the two internal links and the recorded bridge, subtract the mean squared colour gap from each squared gap. Scale by the slider.',
      'Before any clipping, how much do the three corrections add in total?',
      'Zero','The full increase on the bridge',
      'The squared gaps are zero, zero and one. Their mean is one third. At scale 0.6 the bridge gains 0.4 and the two internal corrections are −0.2 each. This extra graph-wide term needs the candidate bridge to be known. Positive correction at one instant does not guarantee lasting repair.')
  ],

  ascent:[
    L(['Gap in degrees',0,90,1,0,60],'Circular capital','\\cos(x^\\circ)\\big(1-\\cos(x^\\circ/2)\\big)','cosine of the gap times one minus cosine of half the gap',
      x=>clean(cos(x*d))*(1-cos(x*d/2)),.06698729810778068,
      'Start two identical clocks 60° apart. Give them one attractive link with its strength fixed for this control. Slide back towards zero as the hands come together. Picture a rectangle with local agreement as its width and circular diversity as its height.',
      'As the hands finally coincide, what happens to this score?',
      'It falls to zero','It reaches its largest possible value',
      'For these unit hands the mean points along the bisector and has length equal to the cosine of half the gap. At 60° the area is about 0.067. As the hands meet the width reaches one and the height vanishes. The ascent theorem concerns a different score called free capital.'),

    L(['Length of the time interval',.01,1,.01,1,.5],'Average rate of area change','-0.02-0.06x','negative zero point zero two minus zero point zero six times x',
      x=>-.02-.06*x,-.05,
      'Start the rectangle at width 0.6 and height 0.8. Each second the width gains 0.2 and the height loses 0.3. Divide the change in area by the length of the interval. Shrink that interval to see the instantaneous rate emerge.',
      'As the interval shrinks to zero, which term disappears from the average rate?',
      'The small corner from changing both sides','The whole effect of changing height',
      'The two strips contribute 0.8 times 0.2 and 0.6 times −0.3 per second. Together they give −0.02. The corner contributes −0.06 times the interval after division. Over half a second the rate is −0.05. In the limit only the two strips remain. This is the product rule.'),

    L(['Signed slope of the hill',-3,3,.1,0,-2],'Rate of gain in negative height','x^2','x squared',
      x=>x*x,4,
      'Give a bead a velocity equal to the negative slope of a hill. Score its motion by the negative of its height, so downhill motion earns a gain. Try the same steepness on opposite sides of the valley.',
      'If a bead starts exactly still at a flat summit under this rule, what is the instantaneous gain?',
      'Zero','Positive because it is high up',
      'The rate of height change is slope times velocity. A slope of −2 gives velocity +2 and a height change of −4 per second. Negating the height gives a gain of four. The square guarantees a nonnegative rate. A zero rate alone cannot tell a summit from a valley.'),

    L(['Positive link strength K',.1,4,.05,1,2],'Slope of the link cost','\\frac{x}{3R_0(x)}','x divided by three times R nought of x',
      x=>x/(3*R0(x)),.9554182844815412,
      'Build one score for the moving phases and links. Each link contributes its strength times the cosine of the gap, less a cost depending only on strength. With r equal to six, factor the local link rate into R₀ times the remaining difference. Take unit adaptation rate.',
      'Why divide the maintenance term by R₀ when finding the slope of this cost?',
      'R₀ multiplies the whole difference','The cosine also has to be divided by R₀',
      'The unfactored link rate is R₀ times the cosine minus one third of the strength. Pull R₀ outside to leave cosine minus the cost slope. At strength two the slope is about 0.955. This cost differs from the fixed-gap potential. The positive multiplier sets how quickly the link follows the common score.'),

    L(['Gap in degrees',0,180,1,0,90],'Instantaneous free capital gain',
      '2\\sin^2(x^\\circ)+q\\left(\\cos(x^\\circ)-\\frac{1}{3q}\\right)^2',
      'twice sine squared plus q times the square of cosine minus one over three q',
      x=>2*sin(x*d)**2+q*(cos(x*d)-1/(3*q))**2,2.248910413763343,
      'Look at one instant with two identical clocks and one adaptive link of strength one. Follow their common free rotation. Use r equal to six and unit adaptation rate. Write q for R₀ at one, about 0.446. Add the two squared phase pulls and the weighted square from the link.',
      'At a zero gap both phase pulls vanish. Must the whole rate vanish?',
      'No, the link can still adapt','Yes, the hands are already aligned',
      'At 90° the pulls are one and minus one, contributing two. The link adds one divided by nine times q, about 0.249. At zero gap the cosine is one, above the cost slope of about 0.747. The link can still gain. Every term must vanish for the sum to vanish.'),

    L(['Length of the first hand',0,2,.05,1,2],'Slope of free capital along the hand','1+x-x^3','one plus x minus x cubed',
      x=>1+x-x**3,-5,
      'Let a hand stretch along the direction of its unit neighbour. At this instant their link has strength one. The reward is their dot product. For each tip, measure how far its squared length is from one. Take a quarter of the square of that distance as a cost.',
      'Can the longer hand be pulled inwards even while the directions agree?',
      'Yes, the radial cost can dominate','No, agreement forces it to stretch',
      'The first hand contributes its length in reward. Its cost is one quarter times the square of the difference between its squared length and one. Differentiate to get cost slope x cubed minus x. At length two the reward slope is one and the cost slope is six. This is one coordinate of the full gradient, which also includes the other tip and the adaptive link.'),

    L(['Adaptation rate',-1,1,.05,1,-1],'Link contribution to the rate',
      'xq\\left(1+\\frac{1}{3q}\\right)^2','x times q times the square of one plus one over three q',
      x=>x*q*(1+1/(3*q))**2,-1.361967046326544,
      'Put two unit hands exactly opposite with one link of strength one and r equal to six. Let q be R₀ at one. The phase forces vanish and the squared link mismatch is positive. Deliberately cross into negative adaptation rates to see where the Lean theorem stops applying.',
      'Does a negative value here contradict the undriven joint ascent theorem?',
      'No, the theorem requires a nonnegative adaptation rate','Yes, a square must always make the total positive',
      'The square is multiplied by the adaptation rate and the positive response q. At rate −1 the product is about −1.362. The phase theorem requires positive links, nonzero r and the specified instantaneous velocities. The amplitude version also needs differentiable tip costs. Neither identity certifies an arbitrary numerical step.'),

    L(['Euler step length',0,2,.05,.25,2],'Proposed gain in negative height','1-(1-2x)^2','one minus the square of one minus twice x',
      x=>1-(1-2*x)**2,-8,
      'Return to a bowl whose height is position squared. Start at position one with downhill velocity −2. An Euler step keeps that starting velocity for the whole step. Compare the proposed endpoint with the start before deciding whether to accept it.',
      'If you reject a step that would lose score and keep the old position, what gain should you record?',
      'Zero','The size of the avoided loss',
      'A quarter step lands at one half and gains 0.75. A step of two lands at −3 and loses eight. Rejecting the latter leaves the score unchanged. Add actual changes along a sequence and the intermediate scores cancel. The sum equals the final score minus the initial score.'),

    L(['Drive minus reference speed',-4,4,.1,0,3],'External work rate','-x','negative x',
      x=>-x,-3,
      'Give both hands moving reference directions. The first hand is a quarter turn ahead of the second after subtracting those references. The link currently has strength one. Match the second drive to its reference and vary only the first. Measure the work this adds to free capital at this instant.',
      'Reverse the mismatch at the very same state. Which part changes sign?',
      'The external work','The sum of the internal squares',
      'The score slope for the first hand is minus the sine of a quarter turn, or −1. Multiply by its excess drive speed. A mismatch of three costs three units per second, enough to outweigh the earlier internal gain of about 2.249 at r equal to six and unit adaptation rate. Matched drives remove this work term.')
  ]
};
