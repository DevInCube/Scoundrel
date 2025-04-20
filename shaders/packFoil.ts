// Vertex shader for pack foil effect
export const vertexShader = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying float vFresnel;

void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    
    // Calculate fresnel effect with increased intensity
    vec3 worldNormal = normalize(mat3(modelMatrix[0].xyz, modelMatrix[1].xyz, modelMatrix[2].xyz) * normal);
    vec3 worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    vec3 worldView = normalize(cameraPosition - worldPosition);
    vFresnel = pow(1.0 - max(dot(worldView, worldNormal), 0.0), 2.0); // Reduced power for stronger effect
    
    gl_Position = projectionMatrix * mvPosition;
}
`;

// Fragment shader - Enhanced Prismatic Pack Foil Effect
export const fragmentShader = `
uniform sampler2D baseTexture;
uniform sampler2D stickerTexture;
uniform bool hasStickerTexture;
uniform float time;
uniform bool isNegative;
uniform float cardId;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying float vTiltAngle;
varying float vFresnel;

// Utility functions
float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

// Improved noise function for more organic patterns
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

// Prismatic color calculation with enhanced intensity
vec3 prismaticColor(vec2 uv, float time) {
    // Create multiple layers of moving patterns with increased scale
    float pattern1 = noise(uv * 4.0 + time * 0.3);  // Increased scale and speed
    float pattern2 = noise(uv * 6.0 - time * 0.4);  // Increased scale and speed
    float pattern3 = noise(uv * 10.0 + time * 0.2); // Increased scale and speed
    
    // Combine patterns for a more pronounced base
    float combinedPattern = pattern1 * 0.5 + pattern2 * 0.3 + pattern3 * 0.2;
    
    // Create rainbow gradient
    float angle = atan(uv.y - 0.5, uv.x - 0.5);
    float dist = length(uv - 0.5);
    
    // Dynamic color calculation with increased saturation
    float hue = angle / (2.0 * 3.14159) + time * 0.2 + dist + combinedPattern * 0.3;
    float sat = 0.9 + combinedPattern * 0.1;  // Increased base saturation
    float val = 0.9 + combinedPattern * 0.1;  // Increased base value
    
    // Convert HSV to RGB
    vec3 color;
    float h = mod(hue * 6.0, 6.0);
    float f = fract(h);
    float p = val * (1.0 - sat);
    float q = val * (1.0 - f * sat);
    float t = val * (1.0 - (1.0 - f) * sat);
    
    if(h < 1.0) color = vec3(val, t, p);
    else if(h < 2.0) color = vec3(q, val, p);
    else if(h < 3.0) color = vec3(p, val, t);
    else if(h < 4.0) color = vec3(p, q, val);
    else if(h < 5.0) color = vec3(t, p, val);
    else color = vec3(val, p, q);
    
    return color;
}

// Light refraction pattern with increased intensity
float refractionPattern(vec2 uv, float time) {
    vec2 rippleUv = uv * 2.0 - 1.0;
    float dist = length(rippleUv);
    float ripple = sin(dist * 15.0 - time * 3.0) * 0.5 + 0.5;  // Increased frequency and speed
    return ripple * smoothstep(1.0, 0.0, dist);
}

void main() {
    // Get base texture
    vec4 baseColor = texture2D(baseTexture, vUv);
    
    // Calculate prismatic effect
    vec3 prismatic = prismaticColor(vUv, time);
    
    // Add refraction with increased intensity
    float refraction = refractionPattern(vUv, time) * 1.5;  // Increased intensity
    
    // Dynamic sparkle effect with increased intensity
    float sparklePattern = noise(vUv * 60.0 + time * 0.8);  // Increased scale and speed
    float sparkle = pow(sparklePattern, 15.0) * 3.0;  // Reduced power for more sparkles, increased intensity
    
    // Combine all effects
    vec3 finalColor = baseColor.rgb;
    
    // Enhanced fresnel influence with increased base blend
    float fresnelFactor = vFresnel * (1.0 + refraction * 0.8);
    
    // Blend prismatic effect with base color more strongly
    finalColor = mix(finalColor, prismatic, fresnelFactor * 0.9);  // Increased blend factor
    
    // Add more intense sparkles
    finalColor += sparkle * fresnelFactor * 1.5;  // Increased sparkle intensity
    
    // Add stronger pulse
    float pulse = sin(time * 2.0) * 0.5 + 0.5;  // Increased frequency
    finalColor += prismatic * pulse * 0.2;  // Increased pulse intensity
    
    // Enhance edges more strongly
    finalColor += prismatic * pow(vFresnel, 1.5) * 0.8;  // Reduced power, increased intensity
    
    // Final adjustments with increased brightness
    finalColor = clamp(finalColor * 1.2, 0.0, 1.0);  // Increased overall brightness
    
    // After pack foil effect, composite the sticker texture on top if it exists
    if (hasStickerTexture) {
        vec4 stickerColor = texture2D(stickerTexture, vUv);
        finalColor = mix(finalColor, stickerColor.rgb, stickerColor.a);
    }
    
    gl_FragColor = vec4(finalColor, baseColor.a);
}
`; 