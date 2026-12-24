// The glass ring. It follows the mouse (or a finger), and bends whatever page is behind it.
const VERTEX = `
attribute vec2 aAngles;
uniform vec2 uAxes;
uniform float uPower, uTube, uHalf;
uniform mat3 uTurn;
varying vec3 vWorld, vNormal;
void main() {
  // A circle when uPower is 1, closer to a rounded rectangle as it gets smaller.
  float c = cos(aAngles.x), s = sin(aAngles.x);
  float ac = max(abs(c), 1e-5), as = max(abs(s), 1e-5);
  vec2 spine = uAxes * vec2(sign(c) * pow(ac, uPower), sign(s) * pow(as, uPower));
  vec2 outward = normalize(vec2(sign(c) * pow(ac, 2.0 - uPower), sign(s) * pow(as, 2.0 - uPower)) / uAxes);
  vec3 normal = vec3(outward * cos(aAngles.y), sin(aAngles.y));
  vNormal = uTurn * normal;
  vWorld = uTurn * (vec3(spine, 0.0) + uTube * normal);
  gl_Position = vec4(vWorld.xy / uHalf, -vWorld.z / uHalf * 0.5, 1.0);
}`;

const FRAGMENT = `
precision highp float;
uniform sampler2D uPage;
uniform float uTube, uHalf;
varying vec3 vWorld, vNormal;
const vec3 VIEW = vec3(0.0, 0.0, 1.0);

vec2 bend(vec3 normal, float density) {
  vec3 direction = refract(-VIEW, normal, 1.0 / density);
  return (vWorld.xy + direction.xy * uTube * 3.4) / uHalf * 0.5 + 0.5;
}

void main() {
  vec3 normal = normalize(vNormal);
  float facing = max(normal.z, 0.0);
  vec3 colour = vec3(
    texture2D(uPage, bend(normal, 1.36)).r,
    texture2D(uPage, bend(normal, 1.42)).g,
    texture2D(uPage, bend(normal, 1.49)).b
  );
  // Glass is darker where you look through more of it, and pale right at the rim.
  colour *= mix(0.62, 1.0, smoothstep(0.0, 0.7, facing));
  colour = mix(colour, vec3(1.0), 0.05 + 0.5 * pow(1.0 - facing, 4.0));
  vec3 key = normalize(normalize(vec3(-0.5, 0.75, 0.7)) + VIEW);
  vec3 fill = normalize(normalize(vec3(0.7, -0.5, 0.6)) + VIEW);
  colour += vec3(1.0) * smoothstep(0.975, 0.992, dot(normal, key)) * 0.95;
  colour += vec3(1.0) * pow(max(dot(normal, fill), 0.0), 50.0) * 0.3;
  gl_FragColor = vec4(colour, 1.0);
}`;

const AROUND = 160;
const ACROSS = 40;

function build(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  const angles = [];
  const faces = [];
  for (let j = 0; j <= ACROSS; j++) {
    for (let i = 0; i <= AROUND; i++) {
      angles.push((i / AROUND) * Math.PI * 2, (j / ACROSS) * Math.PI * 2);
      if (i < AROUND && j < ACROSS) {
        const a = j * (AROUND + 1) + i;
        const c = a + AROUND + 1;
        faces.push(a, a + 1, c, a + 1, c + 1, c);
      }
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(angles), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  const place = gl.getAttribLocation(program, 'aAngles');
  gl.enableVertexAttribArray(place);
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);

  const at = (name) => gl.getUniformLocation(program, name);
  return { faces: faces.length, axes: at('uAxes'), power: at('uPower'), tube: at('uTube'), half: at('uHalf'), turn: at('uTurn') };
}

function turning(x, y) {
  const [a, b, c, d] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y)];
  return new Float32Array([c, b * d, -a * d, 0, a, b, d, -b * c, a * c]);
}

export function createRing({ mirror, names, resting, still }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'ring';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
  if (!gl) return null;
  const where = build(gl);
  const page = document.createElement('canvas');
  const ctx = page.getContext('2d');
  document.body.append(canvas);

  const now = { x: 0, y: 0, ax: 80, ay: 80, tube: 20, power: 1, tilt: 1 };
  let side = 0;
  let density = 1;
  let big = 100;
  let pointer = null; // where the mouse or finger is, in the window
  let parked = null; // where a finger last let go, on the page
  let shown = '';
  let alive = true;

  function resize() {
    big = Math.min(innerWidth * 0.2, innerHeight * 0.17);
    side = Math.ceil(2 * (Math.max(big, 190) * 1.25 + 24));
    density = Math.min(devicePixelRatio || 1, innerWidth < 761 ? 1.5 : 2);
    canvas.width = canvas.height = page.width = page.height = Math.round(side * density);
    canvas.style.width = canvas.style.height = `${side}px`;
    gl.viewport(0, 0, canvas.width, canvas.height);
    shown = '';
  }

  const overName = (y) => names.some((name) => {
    const box = name.getBoundingClientRect();
    return y > box.top - 40 && y < box.bottom + 10;
  });

  // What the ring wants to be: big on the name, small near reading text, wrapped around anything you can press.
  function wish() {
    const free = (x, y, size) => ({ x, y, ax: size, ay: size, tube: size * 0.235, power: 1, tilt: 1 });
    if (!pointer) {
      if (parked) return free(parked.x - scrollX, parked.y - scrollY, parked.size);
      const rest = resting();
      return free(rest.x - scrollX, rest.y - scrollY, big);
    }
    const under = document.elementFromPoint(pointer.x, pointer.y);
    // The demos need a clear view and a precise pointer, so the ring leaves them alone.
    if (under && under.closest('.demo')) return { ...free(pointer.x, pointer.y, 1), tube: 0 };
    const press = under && under.closest('a, button, .cell.real');
    if (press && pointer.mouse) {
      const box = [...press.getClientRects()].find((r) => pointer.y >= r.top - 2 && pointer.y <= r.bottom + 2) || press.getBoundingClientRect();
      if (box.width < 340) {
        const tube = press.classList.contains('cell') ? 7 : 9;
        return {
          x: box.left + box.width / 2, y: box.top + box.height / 2,
          ax: box.width / 2 + tube + 5, ay: box.height / 2 + tube + 3, tube, power: 0.36, tilt: 0,
        };
      }
    }
    if (overName(pointer.y)) return free(pointer.x, pointer.y, big);
    return free(pointer.x, pointer.y, under && under.closest('p, li') ? 24 : 46);
  }

  let last = performance.now();
  let clock = 0;
  function frame(time) {
    if (!alive) return;
    requestAnimationFrame(frame);
    const dt = Math.min((time - last) / 1000, 0.1);
    last = time;
    clock += still ? 0 : dt;

    const goal = wish();
    const pull = still ? 1 : 1 - Math.exp(-dt * 13);
    const before = { x: now.x, y: now.y };
    for (const key in now) now[key] += (goal[key] - now[key]) * pull;
    const lean = { x: (now.x - before.x) * 0.02, y: (now.y - before.y) * 0.02 };

    const left = Math.round(now.x - side / 2);
    const top = Math.round(now.y - side / 2);
    const visible = top < innerHeight && top + side > 0 && now.tube > 1.5;
    canvas.style.display = visible ? '' : 'none';
    if (!visible) return;
    canvas.style.transform = `translate(${left}px, ${top}px)`;

    const place = `${left + scrollX},${top + scrollY}`;
    if (place !== shown || mirror.stale) {
      shown = place;
      mirror.paint(ctx, left + scrollX, top + scrollY, side, density);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, page);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(where.axes, now.ax, now.ay);
    gl.uniform1f(where.power, now.power);
    gl.uniform1f(where.tube, now.tube);
    gl.uniform1f(where.half, side / 2);
    gl.uniformMatrix3fv(where.turn, false, turning(
      (0.5 + Math.sin(clock * 0.6) * 0.22) * now.tilt + Math.max(-0.5, Math.min(0.5, lean.y)),
      (-0.42 + Math.sin(clock * 0.43) * 0.3) * now.tilt + Math.max(-0.5, Math.min(0.5, lean.x)),
    ));
    gl.drawElements(gl.TRIANGLES, where.faces, gl.UNSIGNED_SHORT, 0);
  }

  addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'touch' && !still) pointer = { x: event.clientX, y: event.clientY, mouse: true };
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    // Go back to the name if it is on screen; otherwise wait where the mouse left.
    if (pointer) parked = scrollY < innerHeight / 2 ? null : { x: pointer.x + scrollX, y: pointer.y + scrollY, size: 46 };
    pointer = null;
  });
  if (!still) {
    const follow = (event) => { pointer = { x: event.touches[0].clientX, y: event.touches[0].clientY }; };
    addEventListener('touchstart', follow, { passive: true });
    addEventListener('touchmove', follow, { passive: true });
    for (const name of ['touchend', 'touchcancel']) {
      addEventListener(name, () => {
        if (!pointer) return;
        const under = document.elementFromPoint(pointer.x, pointer.y);
        parked = under && under.closest('.demo') ? null : { x: pointer.x + scrollX, y: pointer.y + scrollY, size: overName(pointer.y) ? big : 46 };
        pointer = null;
      }, { passive: true });
    }
  }
  canvas.addEventListener('webglcontextlost', () => { alive = false; canvas.remove(); });

  resize();
  Object.assign(now, wish());
  requestAnimationFrame(frame);
  return { resize };
}
