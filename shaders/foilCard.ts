// Vertex shader extracted from Card.ts
export const vertexShader = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying float vTiltAngle;

void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalMatrix * normal;
    
    // Calculate tilt angle from model matrix
    // Note: This calculation might be simplified if tilt is passed as a uniform
    vTiltAngle = atan(modelMatrix[1][0], modelMatrix[0][0]); // Extract rotation around Z axis (approximation)
    
    gl_Position = projectionMatrix * mvPosition;
}
`;

// Fragment shader - Improved Foil Effect
export const fragmentShader = `
uniform sampler2D baseTexture;
uniform float time;
uniform bool isNegative;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying float vTiltAngle;

// --- Utility Functions ---
float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

float noise(vec2 st) {
    vec2 i = floor(st);
    vec2 f = fract(st);
    float a = random(i);
    float b = random(i + vec2(1.0, 0.0));
    float c = random(i + vec2(0.0, 1.0));
    float d = random(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

// HSV to RGB conversion
vec3 hsv2rgb(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

// --- Effect Functions ---
vec2 getWaterDistortion(vec2 uv, float time) {
  float distortionX = sin(uv.y * 3.0 + time * 0.3) * 0.005 +
                   sin(uv.y * 6.0 + time * 0.5) * 0.002;
  float distortionY = sin(uv.x * 2.5 + time * 0.4) * 0.005 +
                   sin(uv.x * 5.0 + time * 0.6) * 0.002;
  return vec2(distortionX, distortionY);
}

// Improved holographic color function
vec3 getHoloColor(vec2 uv, float time, float angle, float tilt) {
    // Base hue influenced by UVs, time, tilt, and view angle
    float baseHue = uv.x * 2.0 + uv.y * 1.0 + time * 0.1 + tilt * 3.0 + angle * 1.5;
    
    // Add noise for more organic color patterns
    float hueNoise = noise(uv * 5.0 + time * 0.05) * 0.5; 
    float finalHue = baseHue + hueNoise;
    
    // Saturation: High base saturation, slightly reduced by noise for variation
    float saturation = 0.8 + noise(uv * 2.0 - time * 0.1) * 0.2;
    
    // Value (Brightness): Modulated by noise and viewing angle (brighter at edges)
    float valueNoise = noise(uv * 8.0 + time * 0.2);
    float brightness = 0.6 + valueNoise * 0.4 + pow(angle, 2.5) * 0.5; 
    
    // Convert HSV to RGB
    return hsv2rgb(vec3(mod(finalHue, 1.0), saturation, clamp(brightness, 0.5, 1.2)));
}

// --- Main Shader Logic ---
void main() {
  // Apply distortion if negative
  vec2 uv = vUv;
  if (isNegative) {
    vec2 distortion = getWaterDistortion(vUv, time);
    uv = vUv + distortion;
  }
  vec4 baseColor = texture2D(baseTexture, uv);
  
  // Apply negative inversion if needed
  vec3 color = baseColor.rgb;
  if (isNegative) {
    color = vec3(1.0) - color;
    vec3 waterTint = vec3(0.2, 0.4, 0.7);
    float ripple = sin(length(vUv - 0.5) * 5.0 - time * 1.0) * 0.5 + 0.5;
    ripple *= 0.1;
    color = mix(color, waterTint, ripple);
  }

  // --- Calculate Angles and Fresnel ---
  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(vViewPosition);
  float viewAngleFactor = 1.0 - abs(dot(normal, viewDir)); // Ranges 0 (facing) to 1 (edge)
  float fresnel = pow(viewAngleFactor, 3.0); // Stronger fresnel effect
  float absTilt = abs(vTiltAngle) * 2.0;
  float tiltStrength = smoothstep(0.0, 0.4, absTilt); // Tilt influence ramps up

  // --- Calculate Foil Effect ---
  // Get holographic color based on UV, time, view angle, and tilt
  vec3 holoColor = getHoloColor(uv, time, viewAngleFactor, vTiltAngle);
  
  // Add dynamic sparkles
  float sparkleNoise = noise(uv * 40.0 + time * 0.3);
  float sparkles = pow(sparkleNoise, 15.0) * (0.8 + fresnel * 0.5); // More sparkles at edges
  vec3 sparkleColor = vec3(sparkles);

  // Foil Intensity Calculation
  // Base intensity with noise, boosted by fresnel and tilt
  float baseIntensityNoise = noise(uv * 10.0 - time * 0.15);
  float foilIntensity = 0.3 + baseIntensityNoise * 0.3 + fresnel * 0.5 + tiltStrength * 0.1;
  foilIntensity = clamp(foilIntensity, 0.1, 0.8); // Control overall intensity range

  // Combine holo color and sparkles, modulated by intensity
  vec3 foilEffect = (holoColor + sparkleColor) * foilIntensity;

  // --- Adaptive Blending --- 
  float luminance = dot(color, vec3(0.299, 0.587, 0.114));
  
  // Blend mode for light backgrounds (Screen: brightens without losing detail)
  // We make the foil effect stronger here to be visible on white
  vec3 screenBlend = 1.0 - (1.0 - color) * (1.0 - (foilEffect * 1.5 + sparkles * 0.5)); 
  
  // Blend mode for dark backgrounds (Additive: adds light, good for highlights)
  vec3 additiveBlend = color + foilEffect + sparkles * 0.3; 
  
  // Mix between the two blend modes based on the background luminance
  vec3 finalColor = mix(additiveBlend, screenBlend, luminance);
  
  // Add a subtle grain overlay for texture
  float grain = noise(vUv * 80.0) * 0.05;
  finalColor += grain;
  
  gl_FragColor = vec4(clamp(finalColor, 0.0, 1.5), baseColor.a); // Allow some brightness blowout
}
`;
