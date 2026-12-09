(async () => {
 const box=document.getElementById("historyContent");
 try {
  const response=await fetch("/api/history",{credentials:"same-origin"});
  if(response.status===401){location.replace("/");return;}
  if(!response.ok) throw new Error("Could not load history.");
  const data=await response.json();
  if(!data.summary.length){box.innerHTML='<div class="history-empty"><h2>No game history yet</h2><p>Play a game and finish a round. Your results will appear here.</p><a class="btn" href="/game">Play games</a></div>';return;}
  const table=document.createElement("table");table.className="history-table";
  table.innerHTML="<thead><tr><th>Game</th><th>Times played</th><th>Wins</th><th>Best score</th><th>Latest score</th></tr></thead>";
  const body=document.createElement("tbody");
  data.summary.forEach(item=>{const tr=document.createElement("tr");[item.gameName,item.plays,item.wins,item.bestScore,item.latestScore].forEach(value=>{const td=document.createElement("td");td.textContent=String(value);tr.append(td);});body.append(tr);});
  table.append(body);box.replaceChildren(table);
 } catch(error){box.textContent=error.message;}
})();
document.getElementById("logoutBtn").addEventListener("click",async()=>{await fetch("/api/auth/logout",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:"{}"});location.replace("/");});
