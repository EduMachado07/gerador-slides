vec3 scene(vec2 uv, vec2 frag, float t){
  vec2 c = vec2(.14,.06);
  vec2 d = uv - c;
  float r = length(d);
  float th = atan(d.y, d.x) + 3.14159265;
  float R = r*30.;
  float A = th/TAU*24. + R*.10;
  float s = pfbm(vec2(A + 3.*t, R*.9), vec2(3., 4096.), 4);
  float s2 = pfbm(vec2(A*2. + 6.*t + 9., R*2.2), vec2(6., 4096.), 3);
  float hair = mix(s, s2, .45);
  hair = mix(.5, hair, smoothstep(.03,.32,r));            // olho do redemoinho liso
  vec2 p = uv*.9 + vec2(4.4,2.2);
  float body = fbmFlow(p, vec2(.30,.20), t, 4);
  vec3 col = mix(vec3(.008,.025,.17), vec3(.06,.26,.82), smoothstep(.22,.78,hair));
  col = mix(col, vec3(.09,.36,.95), smoothstep(.55,.95,body)*.40);
  float dk = smoothstep(.15,.85, dot(uv, vec2(.58,.81)) + (body-.5)*.9);
  col *= mix(1., .10, dk*.88);
  float arms = .5+.5*sin(4.*th + log(r+.04)*5. - TAU*t);
  col += vec3(.16,.38,.95)*pow(arms,4.)*smoothstep(.0,.35,r)*.10;
  col *= mix(.50, 1.22, smoothstep(.0,.8,r));
  return col;
}
