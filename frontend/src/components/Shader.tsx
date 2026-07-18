import { useEffect, useRef } from "react";

export function Shader() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Sync the WebGL drawing-buffer size with the CSS-driven layout size.
    function syncSize() {
      if (!canvas) return;
      const w = canvas.clientWidth || 1280;
      const h = canvas.clientHeight || 720;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }
    
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(syncSize);
      resizeObserver.observe(canvas);
    }
    syncSize();

    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return;
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const glContext = gl as any;
    
    const vs = `attribute vec2 a_position;
varying vec2 v_texCoord;
void main() {
  v_texCoord = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;
    const fs = `precision highp float;
varying vec2 v_texCoord;
uniform float u_time;
uniform vec2 u_resolution;

float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
}

void main() {
    vec2 st = v_texCoord;
    vec3 color = vec3(0.02, 0.02, 0.03); // Deep Obsidian
    
    // Grid system
    vec2 grid = fract(st * 30.0);
    float line = smoothstep(0.0, 0.02, grid.x) * smoothstep(0.0, 0.02, grid.y);
    color += (1.0 - line) * 0.03;
    
    // Cyber pulses
    float speed = u_time * 0.4;
    float row = floor(st.y * 50.0);
    float offset = random(vec2(row));
    float pulse = smoothstep(0.95, 1.0, fract(st.x * 2.0 - speed + offset));
    
    if (pulse > 0.0) {
        color += vec3(0.18, 0.56, 1.0) * pulse * 0.15;
    }
    
    // Glowing nodes
    vec2 nodePos = floor(st * 20.0) / 20.0 + 0.025;
    float node = 1.0 - smoothstep(0.0, 0.005, distance(st, nodePos));
    float nodeActive = step(0.99, random(nodePos + floor(u_time * 2.0)));
    color += vec3(0.18, 0.56, 1.0) * node * nodeActive * 0.5;

    // Vignette
    float d = distance(st, vec2(0.5));
    color *= 1.1 - d;
    
    gl_FragColor = vec4(color, 1.0);
}`;
    function cs(type: number, src: string) {
      const s = glContext.createShader(type);
      glContext.shaderSource(s, src);
      glContext.compileShader(s);
      return s;
    }
    const prog = glContext.createProgram();
    glContext.attachShader(prog, cs(glContext.VERTEX_SHADER, vs));
    glContext.attachShader(prog, cs(glContext.FRAGMENT_SHADER, fs));
    glContext.linkProgram(prog);
    glContext.useProgram(prog);
    const buf = glContext.createBuffer();
    glContext.bindBuffer(glContext.ARRAY_BUFFER, buf);
    glContext.bufferData(glContext.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), glContext.STATIC_DRAW);
    const pos = glContext.getAttribLocation(prog, 'a_position');
    glContext.enableVertexAttribArray(pos);
    glContext.vertexAttribPointer(pos, 2, glContext.FLOAT, false, 0, 0);
    const uTime = glContext.getUniformLocation(prog, 'u_time');
    const uRes = glContext.getUniformLocation(prog, 'u_resolution');
    const uMouse = glContext.getUniformLocation(prog, 'u_mouse');

    const mouse = { x: canvas.width / 2, y: canvas.height / 2 };
    const onMouseMove = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        const nx = (event.clientX - rect.left) / rect.width;
        const ny = 1.0 - (event.clientY - rect.top) / rect.height;
        mouse.x = nx * canvas.width;
        mouse.y = ny * canvas.height;
      }
    };
    window.addEventListener('mousemove', onMouseMove);

    let animationFrameId: number;

    function render(t: number) {
      if (typeof ResizeObserver === 'undefined') syncSize();
      glContext.viewport(0, 0, canvas!.width, canvas!.height);
      if (uTime) glContext.uniform1f(uTime, t * 0.001);
      if (uRes) glContext.uniform2f(uRes, canvas!.width, canvas!.height);
      if (uMouse) glContext.uniform2f(uMouse, mouse.x, mouse.y);
      glContext.drawArrays(glContext.TRIANGLE_STRIP, 0, 4);
      animationFrameId = requestAnimationFrame(render);
    }
    render(0);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      cancelAnimationFrame(animationFrameId);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full" style={{ display: 'block' }}>
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  );
}
