// Vertex shader for negative cards
export const vertexShader = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalMatrix * normal;
    gl_Position = projectionMatrix * mvPosition;
}
`;

// Fragment shader for negative cards
export const fragmentShader = `
uniform sampler2D baseTexture;
uniform float time;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;

// Function to create water distortion
vec2 getWaterDistortion(vec2 uv, float time) {
    // Multiple sine waves at different frequencies and amplitudes
    // Reduced frequency (wider waves) and amplitude
    float distortionX = sin(uv.y * 3.0 + time * 0.3) * 0.005 +
                       sin(uv.y * 6.0 + time * 0.5) * 0.002;
    float distortionY = sin(uv.x * 2.5 + time * 0.4) * 0.005 +
                       sin(uv.x * 5.0 + time * 0.6) * 0.002;
    return vec2(distortionX, distortionY);
}

void main() {
    // Create watery distortion
    vec2 distortion = getWaterDistortion(vUv, time);
    vec2 distortedUV = vUv + distortion;
    
    // Sample the texture with distorted UVs
    vec4 baseColor = texture2D(baseTexture, distortedUV);
    
    // Invert the colors with a time-based ripple effect
    // Reduced frequency for wider ripples
    float ripple = sin(length(vUv - 0.5) * 5.0 - time * 1.0) * 0.5 + 0.5;
    ripple *= 0.1; // Reduce intensity even more
    
    // Create water-like color with blue-green tint
    vec3 waterTint = vec3(0.2, 0.4, 0.7);
    
    // Invert colors
    vec3 invertedColor = vec3(1.0) - baseColor.rgb;
    
    // Mix inverted colors with water tint based on ripple
    vec3 waterColor = mix(invertedColor, waterTint, ripple);
    
    // Calculate fresnel effect for edges
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - abs(dot(normal, viewDir)), 3.0);
    
    // Add flowing water highlights - wider spacing, less intensity
    float highlight = sin(vUv.x * 8.0 + vUv.y * 6.0 + time * 1.5) * 0.5 + 0.5;
    highlight = pow(highlight, 10.0) * 0.1; // Make highlights sharper and even less intense
    
    // Apply fresnel and highlights
    vec3 finalColor = waterColor + fresnel * 0.15 + highlight;
    
    // Add subtle color shift over time - reduced intensity
    float shift = sin(time * 0.15) * 0.05;
    finalColor.r += shift;
    finalColor.b -= shift;
    
    gl_FragColor = vec4(finalColor, baseColor.a);
}
`; 