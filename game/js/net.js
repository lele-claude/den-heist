// Private-code lobbies. Everyone publishes one small state object about 12 times a second;
// the lobby's creator (the host) also publishes the world. Two ways to connect, same behaviour:
//  - on claude.ai the page uses the artifact's live rooms
//  - anywhere else (itch.io, Netlify, GitHub Pages...) it uses PeerJS (WebRTC), relayed by the host
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const makeCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), n => ALPHA[n % ALPHA.length]).join('');
let platform;   // promise of the claude.ai room capability, or null
export function initNet() { platform = window.claude?.use ? window.claude.use('room').catch(() => null) : Promise.resolve(null); }
const wait = (p, ms, msg) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error(msg)), ms))]);

export class Net {
  constructor() { this.peers = new Map(); this.on = false; this.host = false; this.id = 'me'; this.code = ''; this.onLost = () => {}; }
  async create(code) { await this.open(code, true); }
  async join(code) {
    await this.open(code, false);
    for (let i = 0; i < 80; i++) { if (this.hostId()) return; await new Promise(r => setTimeout(r, 100)); }
    await this.leave(); throw new Error('No lobby with that code');
  }
  async open(code, host) {
    if (this.on) await this.leave(); this.code = code; this.host = host; this.peers.clear();
    const room = await wait(platform, 9000, 'Could not reach multiplayer').catch(() => null);
    if (room) await this.openRoom(room, code); else if (window.claude) throw new Error('Multiplayer needs a signed-in Claude account'); else await this.openPeer(code, host);
    this.on = true; this.t = 0;
  }
  async openRoom(room, code) {
    try { this.room = await room.join('heist-' + code.toLowerCase()); } catch (e) { throw new Error(e?.code === 'not_granted' || e?.code === 'not_permitted' ? 'This account cannot join live rooms here' : 'Could not connect, try again'); }
    const read = list => { const seen = new Set(); for (const p of list) { if (p.sameTab) { this.id = p.peer; continue; } if (p.kind !== 'viewer' || !p.presence?.s) continue; seen.add(p.peer); this.peers.set(p.peer, p.presence.s); } for (const k of [...this.peers.keys()]) if (!seen.has(k)) this.peers.delete(k); };
    this.off = this.room.onPeers(c => read(c.peers), () => this.lost()); this.publish = s => this.room?.presence({ s }).catch(() => {});
  }
  async openPeer(code, host) {
    if (!window.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('Could not load multiplayer')); document.head.append(s); });
    const cfg = window.PEER_CONFIG || {}, hostKey = 'foxheist-' + code.toLowerCase(), peer = this.peer = host ? new window.Peer(hostKey, cfg) : new window.Peer(cfg);
    await wait(new Promise((ok, no) => { peer.on('open', ok); peer.on('error', e => no(new Error(e.type === 'unavailable-id' ? 'Code already in use, try again' : e.type === 'peer-unavailable' ? 'No lobby with that code' : 'Could not connect')));}), 12000, 'Could not connect'); this.id = peer.id;
    if (host) { this.links = new Map(); peer.on('connection', c => { if (this.links.size > 6) return c.close(); c.on('open', () => this.links.set(c.peer, c)); c.on('data', d => { if (d && typeof d === 'object') this.peers.set(c.peer, d); }); const bye = () => { this.links.delete(c.peer); this.peers.delete(c.peer); }; c.on('close', bye); c.on('error', bye); });
      this.publish = s => { const all = { [this.id]: s }; for (const [k, v] of this.peers) all[k] = v; for (const c of this.links.values()) if (c.open && (c.dataChannel?.bufferedAmount || 0) < 60000) c.send(all); };
    } else { const c = peer.connect(hostKey, { reliable: true, serialization: 'json' }); await wait(new Promise((ok, no) => { c.on('open', ok); c.on('error', no); peer.on('error', e => no(new Error(e.type === 'peer-unavailable' ? 'No lobby with that code' : 'Could not connect'))); }), 12000, 'Could not reach that lobby'); c.on('data', all => { if (!all || typeof all !== 'object') return; for (const k in all) if (k !== this.id && all[k]) this.peers.set(k, all[k]); for (const k of [...this.peers.keys()]) if (!(k in all)) this.peers.delete(k); }); c.on('close', () => this.lost()); this.publish = s => c.open && c.send(s); }
  }
  hostId() { for (const [k, v] of this.peers) if (v.host) return k; return null; }
  send(s, dt) { if (!this.on) return; this.t -= dt; if (this.t > 0) return; this.t = .08; this.publish(s); if (!this.host) { if (this.hostId()) this.gone = 0; else if ((this.gone = (this.gone || 0) + .08) > 5) this.lost(); } }
  lost() { if (!this.on) return; this.leave(); this.onLost(); }
  async leave() { this.on = false; this.host = false; this.code = ''; this.gone = 0; this.peers.clear(); this.off?.(); this.off = null; const r = this.room; this.room = null; try { await r?.leave(); } catch {} this.peer?.destroy(); this.peer = null; }
}
