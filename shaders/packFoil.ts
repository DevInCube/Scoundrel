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
uniform float time;
uniform vec2 resolution;
uniform float tiltAngle;

varying vec2 vUv;

void main() {
    vec2 uv = vUv;
    vec4 baseColor = texture2D(baseTexture, uv);
    vec3 finalColor = baseColor.rgb;
    
    // Apply pack foil effect
    // ... existing foil effect code ...
    
    gl_FragColor = vec4(finalColor, baseColor.a);
}
`; 