// Who may read or write which member-app document. The same rules the Coach app declared on claude.ai,
// now enforced on our server for every request:
//   data/users/<id>/*                 only that person (not even the owner)
//   clients/<id>  and clients/<id>/** that client and the owner (coach)
//   clients  (the roster list)        the owner only
//   wall/<uid>                        every member reads; each writes only their own; the owner can edit any
// Anything else is denied.
const SEG = /^[A-Za-z0-9_.:-]{1,80}$/;

export function splitPath(path) {
  const parts = String(path || '').split('/');
  if (!parts.length || parts.some(p => !SEG.test(p))) return null;
  return parts;
}

// col = collection path (odd number of segments), id = document id or null for a whole-collection read.
export function can(user, op, col, id) {
  const c = splitPath(col);
  if (!c || (id != null && !SEG.test(id))) return false;
  const owner = user.role === 'owner';
  const me = user.id;
  // data/users/<me>
  if (c[0] === 'data' && c[1] === 'users' && c.length === 3) return c[2] === me;
  // clients collection: a client's own summary doc, or the owner's roster
  if (c[0] === 'clients' && c.length === 1) {
    if (id == null) return owner && op === 'read';
    return id === me || owner;
  }
  // clients/<cid>/<sub>
  if (c[0] === 'clients' && c.length === 3 && ['messages', 'audits', 'feedback'].includes(c[2])) return c[1] === me || owner;
  // wall
  if (c[0] === 'wall' && c.length === 1) {
    if (op === 'read') return true;
    return id === me || owner;
  }
  return false;
}
