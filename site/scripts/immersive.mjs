import fs from 'node:fs';
import path from 'node:path';

const read = file => fs.readFileSync(file,'utf8');
export const instruments = {
  ocean: ['An ocean of clocks','Draw a disturbance across a sea of turning hands. Can the connections learn its shape?'],
  elements: ['The elements','Take one electron from an atom. Where in the table does it cost the most energy?'],
  clifford: ['Clifford algebra','Turn one arrow through another. Discover how a plane can carry a rotation.']
};
export const studioURL='/curriculum/studio/';

export function gallery(src,dist,pages){
  return Object.keys(instruments).map(slug=>{
    const dir=path.join(src,'physics',slug);
    const {title,lead,question,...rest}=JSON.parse(read(path.join(dir,'guide.json')));
    const symbols=JSON.parse(read(path.join(dir,'symbols.json')));
    const url='/physics/'+slug+'/', guide='/data/physics/guides/'+slug+'.json';
    const prompt='Ask for a prediction before each activity. Wait for the learner’s observation, then compare it with notice. Keep the stated limits visible.';
    fs.mkdirSync(path.dirname(path.join(dist,guide)),{recursive:true});
    fs.writeFileSync(path.join(dist,guide),JSON.stringify({version:1,title,question,lead,url,prompt,...rest,symbols},null,2)+'\n');
    pages.push({relPath:url.slice(1)+'index.html',meta:{
      title,description:lead,track:'learn',trackLabel:'The studio',wide:true,noSidebar:true,noAmbient:true,
      layerTags:['intuition','interactive','formalism','evidence','boundary'],journeyGuide:guide,
      style:slug,symbols,scripts:['/js/physics/'+slug+'.js']
    },body:read(path.join(dir,'lab.html'))});
    return {title,url,guide,question};
  });
}
export const launch = slug=>`<a href="{{ROOT}}/physics/${slug}/">${instruments[slug][0]} ↗</a>`;
export const studioDoors=`<nav aria-label="Open the studio" class="pj-studio"><a href="{{ROOT}}${studioURL}">The maths studio →</a>${Object.keys(instruments).map(launch).join('')}</nav>`;
export function chapterLaunch(slug){
  const lab=({order:'ocean',vacuum:'ocean',motion:'ocean',rotation:'clifford',primitive:'clifford',forces:'clifford',nuclei:'elements','periodic-table':'elements',chemistry:'elements'})[slug];
  return lab?launch(lab):`<a href="{{ROOT}}${studioURL}">The maths studio →</a>`;
}
