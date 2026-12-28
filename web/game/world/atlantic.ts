import { Mesh, PlaneGeometry, ShaderMaterial, TextureLoader } from "three";
import water from "../../assets/abyss-table.webp";
import type { WeatherProfile } from "../weather-plan.ts";

// Warp two crossing wave trains in chart space. Keep the wake in world
// coordinates so changing the aspect ratio never stretches the wavelength.
export function atlantic() {
  const uniforms = {
    chart: { value: new TextureLoader().load(water) },
    seconds: { value: 0 },
    swell: { value: 0 },
    mist: { value: 0 },
    dawn: { value: 0 },
  };
  const sea = new Mesh(
    new PlaneGeometry(42, 32),
    new ShaderMaterial({
      uniforms,
      vertexShader: `
    varying vec2 p;
    void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
      fragmentShader: `
    varying vec2 p;
    uniform sampler2D chart;
    uniform float seconds,swell,mist,dawn;
    void main(){
      float t=seconds;
      vec2 uv=p/vec2(17.,10.);
      vec2 delta=vec2(sin(p.y*8.+p.x*.9+t)+.5*sin(p.x*4.+t*1.6),
                      cos(p.x*5.-p.y*6.-t*.8)+sin(p.y*3.+t*1.5));
      vec2 st=.5+uv+delta*(.0028+.004*swell);
      vec3 ink=texture2D(chart,abs(mod(st,2.)-1.)).rgb;
      float line=length(max(abs(p)-vec2(5.83,3.),0.))-.48;
      float ripple=sin(21.*line+delta.x*3.+p.y*3.-t*3.);
      float spray=pow(max(0.,ripple),6.)*exp(-abs(line)*3.);
      vec3 col=ink*vec3(.88,1.24,1.36)+vec3(.007,.062,.067);
      col+=vec3(.24,.54,.56)*spray*(.34+swell);
      col+=mist*vec3(.14,.22,.24)*smoothstep(.0,1.7,delta.x*.6+delta.y*.3);
      col*=.36+.64*smoothstep(-.23,.7,line);
      col+=dawn*vec3(.85,.62,.36)*smoothstep(.0,6.,p.y);
      gl_FragColor=vec4(col,1.);
    }`,
    }),
  );
  sea.position.z = -1;
  return {
    sea,
    update(t: number, w: WeatherProfile) {
      uniforms.seconds.value = t;
      uniforms.swell.value = w.surge;
      uniforms.mist.value = w.mist;
      uniforms.dawn.value = w.dawn;
    },
    dispose() {
      uniforms.chart.value.dispose();
    },
  };
}
