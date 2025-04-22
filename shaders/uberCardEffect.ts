// shaders/uberCardEffect.ts

// --- Vertex Shader (Common) ---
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

// --- Fragment Shader (Basic Card) ---
export const fragmentShader = `
uniform sampler2D cardTexture;
uniform float time;
uniform bool isHovered;
uniform bool isSelected;
uniform bool isDragging;
uniform bool isFaceDown;
uniform vec2 resolution;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
    // Sample the texture
    vec4 color = texture2D(cardTexture, vUv);
    
    // Basic lighting
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - abs(dot(normal, viewDir)), 2.0);
    
    // Add subtle highlight on edges
    vec3 finalColor = color.rgb + fresnel * 0.1;
    
    // Add subtle darkening when card is face down
    if (isFaceDown) {
        finalColor *= 0.95;
    }
    
    // Add subtle highlight when card is hovered or selected
    if (isHovered || isSelected) {
        finalColor += 0.05;
    }
    
    // Add subtle shadow when dragging
    if (isDragging) {
        finalColor *= 0.98;
    }
    
    gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), color.a);
}
`; 