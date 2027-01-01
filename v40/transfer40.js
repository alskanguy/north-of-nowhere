/* Portable Frontier saves. Import is staged; the current save is only
   replaced after the imported world has successfully rendered. */
'use strict';
const transferFormat40='north-of-nowhere-frontier';
const pendingKey40='north-nowhere-frontier-v1-pending-import';
const previousKey40='north-nowhere-frontier-v1-before-import';
let pendingImport40=null,importCandidate40=null,importRead40=0,loadFailure40=null;
const object40=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
function validateSave40(v){
 if(!object40(v)||v.v!==1||!object40(v.cam)||!object40(v.skills)||!Number.isSafeInteger(v.day)||v.day<0||!Number.isFinite(v.hour)||v.hour<0||v.hour>=24)throw Error('Not a supported Frontier RPG saved game.');
 for(let k of ['x','z','yaw','pitch'])if(!Number.isFinite(v.cam[k]))throw Error('The saved player position is invalid.');
 if(Math.abs(v.cam.x)>1000||Math.abs(v.cam.z)>1000)throw Error('The saved player position is outside the wilderness.');
 for(let k of ['hp','hunger','thirst','stamina','warm'])if(!Number.isFinite(v[k])||v[k]<0||v[k]>100)throw Error('The saved player condition is invalid.');
 for(let k of ['gear','wear','carcasses','felled','used','projects','improvements','remoteCamps','homeStock','layout38','lights38','fieldLoads','riverDocks39','riverLandings39','canoe','otherCanoe39','netSets41'])if(v[k]!=null&&!object40(v[k]))throw Error('Invalid save section: '+k+'.');
 for(let k of ['log','drying','trailFires'])if(v[k]!==undefined&&!Array.isArray(v[k]))throw Error('Invalid save section: '+k+'.');
 for(let k of Object.keys(v.skills))if(!Number.isFinite(v.skills[k])||v.skills[k]<0)throw Error('Invalid skill value.');
 // Keep the exact data, including all nested inventories and tagged cargo.
 return v;
}
function decodeTransfer40(raw){
 if(typeof raw!=='string'||raw.length>8*1024*1024)throw Error('The save file is too large or unreadable.');
 let v;try{v=JSON.parse(raw)}catch{throw Error('This is not a valid JSON save file.')}
 if(v?.format===transferFormat40){if(v.schema!==1)throw Error('This save file format is not supported yet.');v=v.save}
 // Old standalone raw v1 saves are also valid.
 return validateSave40(v);
}
function encodeTransfer40(v){return JSON.stringify({format:transferFormat40,schema:1,gameVersion:41,exportedAt:new Date().toISOString(),save:validateSave40(v)},null,2)}
function saveSnapshot40(){syncStorage(true);return {...s,cam:{x:cam.x,z:cam.z,yaw:cam.yaw,pitch:cam.pitch}}}
function exportTransfer40(backup=false){
 try{
  let v=backup?decodeTransfer40(localStorage.getItem(previousKey40)):startupReady?saveSnapshot40():decodeTransfer40(localStorage.getItem(SAVE));
  let content=encodeTransfer40(v),blob=new Blob([content],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='north-of-nowhere-'+(backup?'previous-':'')+'year-'+(Math.floor(v.day/120)+1)+'-day-'+(v.day%120+1)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  if(startupReady)toast('Save exported. Keep this JSON file safe.');
 }catch(e){if(startupReady)toast('Export failed: '+e.message);else $('startupDetail').textContent='Export failed: '+e.message}
}
function stageImport40(v){
 const next=JSON.stringify(validateSave40(v));
 if(localStorage.getItem(pendingKey40))throw Error('An import is already staged. Reload the game to finish it.');
 // Write and verify the backup before writing the staged candidate.
 const old=localStorage.getItem(SAVE);
 if(old!==null){localStorage.setItem(previousKey40,old);if(localStorage.getItem(previousKey40)!==old)throw Error('Could not verify the backup.');}
 localStorage.setItem(pendingKey40,next);
 if(localStorage.getItem(pendingKey40)!==next)throw Error('Could not verify the staged save.');
 return next;
}
function readPending40(){
 let raw=localStorage.getItem(pendingKey40);if(raw===null)return null;
 pendingImport40=raw;return decodeTransfer40(raw);
}
function commitImport40(){
 if(!pendingImport40)return false;
 if(localStorage.getItem(pendingKey40)!==pendingImport40)throw Error('The staged import changed in another tab. The original save was retained.');
 let next=JSON.stringify(saveSnapshot40());
 // setItem is atomic; if quota prevents it, the old SAVE remains intact.
 localStorage.setItem(SAVE,next);
 if(localStorage.getItem(SAVE)!==next)throw Error('Could not verify the imported save.');
 localStorage.removeItem(pendingKey40);pendingImport40=null;
 return true;
}
function discardPending40(){
 if(!pendingImport40)return false;
 try{if(localStorage.getItem(pendingKey40)===pendingImport40)localStorage.removeItem(pendingKey40);pendingImport40=null;return true}catch{return false}
}
function transfersPanel40(){
 mode='transfer40';importCandidate40=null;importRead40++;
 let available=false;try{available=!!localStorage.getItem(previousKey40)}catch{}
 panel('Saved games','PORTABLE HOMESTEAD','<p>Your game saves in this browser. Export a file to keep a backup or move your entire homestead to another browser or host.</p><div class="buttons"><button id="export40" class="primary">Export saved game</button></div><h3>Import a saved game</h3><p>Select a Frontier RPG JSON file. You will review it before replacing your current game. The previous save is kept as a recovery copy.</p><label for="importFile40">Saved game file</label><input id="importFile40" type="file" accept=".json,application/json"><p id="transferStatus40" role="status"></p><div class="buttons"><button id="confirmImport40" disabled>Import selected save</button><button id="pause40">Back</button></div>'+(available?'<h3>Previous save</h3><p>The recovery copy is from before your last import.</p><div class="buttons"><button id="exportPrevious40">Export previous save</button><button id="restorePrevious40">Review previous save</button></div>':''));
}
function reviewImport40(v){
 importCandidate40=validateSave40(v);
 const status=$('transferStatus40');status.textContent='Year '+(Math.floor(v.day/120)+1)+' · '+S[Math.floor(v.day/30)%4]+' day '+(v.day%30+1)+' · '+(v.cabin?'Cabin built':'No cabin yet')+' · '+(v.otherCanoe39||v.canoe?.waterway==='river'?'River canoe built':'No river canoe');
 $('confirmImport40').disabled=false; $('confirmImport40').textContent='Review and confirm import';
}
async function chooseImport40(file){
 const token=++importRead40;importCandidate40=null;$('confirmImport40').disabled=true;
 if(!file){$('transferStatus40').textContent='No file selected.';return}
 try{if(file.size>8*1024*1024)throw Error('Save file is too large.');const v=decodeTransfer40(await file.text());if(token===importRead40&&mode==='transfer40')reviewImport40(v)}
 catch(e){if(token===importRead40&&mode==='transfer40')$('transferStatus40').textContent=e.message}
}
function confirmImportPanel40(){
 if(!importCandidate40)return;mode='importConfirm40';
 panel('Replace current saved game?','CONFIRM IMPORT','<p>Your current game will be preserved as a recovery copy. The selected save will be loaded, checked and committed only if the 3D world starts successfully.</p><div class="buttons"><button id="applyImport40" class="primary">Import and reload</button><button id="transfers40">Cancel</button></div><p id="transferStatus40" role="status"></p>');
}
function applyImport40(){
 if(!importCandidate40)return;
 try{if(startupReady)save();stageImport40(importCandidate40);startupReady=false;location.reload()}
 catch(e){$('transferStatus40').textContent='Import not completed: '+e.message}
}
function transferClick40(b){
 switch(b.id){
 case 'transfers40':transfersPanel40();return true;
 case 'export40':exportTransfer40();return true;
 case 'exportPrevious40':exportTransfer40(true);return true;
 case 'restorePrevious40':try{reviewImport40(decodeTransfer40(localStorage.getItem(previousKey40)))}catch(e){$('transferStatus40').textContent=e.message}return true;
 case 'confirmImport40':confirmImportPanel40();return true;
 case 'applyImport40':applyImport40();return true;
 case 'pause40':pause();return true;
 }return false;
}
