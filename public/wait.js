// asking makes the server prepare the signed copy, and it answers when it is done. If that fails: again every 2 seconds, then slower
let n = 0; const look = async () => { try { if ((await (await fetch(`${location.pathname}/state`)).json()).ready) return location.reload(); } catch {} setTimeout(look, ++n < 30 ? 2000 : 15000); }; look();
