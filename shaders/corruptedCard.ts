// Vertex shader (can be the same as other card shaders)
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

// Fragment shader - Corrupted Effect with Large Glitches
export const fragmentShader = `
uniform sampler2D baseTexture;
uniform float time;
varying vec2 vUv;

// Simple noise function
float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

// Value noise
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

// Block glitch function
vec2 blockGlitch(vec2 uv, float blockSize) {
    vec2 block = floor(uv * blockSize) / blockSize;
    float blockRandom = random(block + floor(time * 2.0));
    if (blockRandom > 0.93) {
        uv.x = block.x + fract(uv.x * blockSize) / blockSize + (random(block) - 0.5) * 0.2;
    }
    return uv;
}

void main() {
    vec2 uv = vUv;
    
    // --- Large Block Glitches ---
    // Apply glitches at different scales
    uv = blockGlitch(uv, 8.0);  // Large blocks
    uv = blockGlitch(uv, 16.0); // Medium blocks
    
    // --- Major Horizontal Displacement ---
    float rowIndex = floor(uv.y * 12.0); // Larger rows
    float rowTime = time + rowIndex;
    float largeDisplacement = (noise(vec2(rowIndex * 0.2, time * 0.2)) - 0.5) * 0.3;
    
    // Occasional extreme glitches
    if (random(vec2(floor(time * 2.0), rowIndex)) > 0.85) {
        largeDisplacement *= 2.0 + random(vec2(rowIndex, time)) * 3.0;
    }
    
    uv.x += largeDisplacement;

    // --- Video Feed Glitch Effects ---
    // Vertical sync offset (creates that VHS tracking effect)
    float verticalSync = sin(uv.y * 50.0 + time * 2.0) * 0.02;
    verticalSync += sin(uv.y * 10.0 - time * 3.0) * 0.01;
    uv.x += verticalSync;

    // Horizontal line shift (video scanline distortion)
    float lineShift = 0.0;
    float lineCount = 40.0; // Number of scan lines
    float lineIndex = floor(uv.y * lineCount);
    
    // Create periodic line shifts
    lineShift = sin(lineIndex * 0.2 + time * 2.0) * 0.02;
    
    // Add random jumps to some lines
    if (random(vec2(floor(time * 4.0), lineIndex)) > 0.85) {
        lineShift *= 3.0 * (sin(time * 10.0 + lineIndex) * 0.5 + 0.5);
    }
    
    // Apply the line shift
    uv.x += lineShift;

    // --- Aggressive Color Channel Separation ---
    float separation = 0.1;
    float timeScale = time * 0.5;
    
    // Make separation follow the video distortion
    separation *= (1.0 + sin(lineIndex * 0.5 + timeScale) * 0.5);
    
    // Apply different offsets for each color channel with video-like artifacts
    float r = texture2D(baseTexture, uv + vec2(separation * sin(timeScale + verticalSync), lineShift * 0.5)).r;
    float g = texture2D(baseTexture, uv + vec2(-separation * cos(timeScale + 1.0 + verticalSync), -lineShift * 0.3)).g;
    float b = texture2D(baseTexture, uv + vec2(separation * sin(timeScale + 2.0 + verticalSync), lineShift * 0.7)).b;
    
    vec3 color = vec3(r, g, b);

    // --- Video Scan Lines ---
    // Main scan line effect
    float scanLineIntensity = 0.85 + sin(uv.y * lineCount * 3.14159 + time * 0.5) * 0.15;
    color *= scanLineIntensity;
    
    // Interlaced scan effect
    float interlace = sin(uv.y * lineCount * 2.0 + time * 10.0) * 0.05;
    color += vec3(interlace);

    // Rolling line effect (like old CRT)
    float roll = sin(uv.y * 4.0 + time * 3.0) * 0.02;
    color *= (1.0 + roll);

    // --- Video Color Bleeding ---
    // Add color bleeding effect typical in old video
    float bleedAmount = 0.04;
    vec2 bleedUV = uv + vec2(bleedAmount * sin(time + uv.y * 40.0), 0.0);
    vec3 bleedColor = texture2D(baseTexture, bleedUV).rgb;
    color = mix(color, bleedColor, 0.2);

    // --- Color Distortion ---
    color *= 0.7; // Less dark to show scan lines better
    float avgColor = dot(color, vec3(0.299, 0.587, 0.114));
    color = mix(vec3(avgColor), color, 0.4);

    // --- Video Signal Interference ---
    // Add horizontal interference bands
    float interference = sin(uv.y * 50.0 - time * 5.0) * sin(time * 20.0) * 0.05;
    color += vec3(interference);

    // Random horizontal sync loss
    if (random(vec2(floor(time * 2.0), floor(uv.y * 20.0))) > 0.97) {
        float syncLoss = random(vec2(uv.x * 100.0, time));
        color = mix(color, vec3(syncLoss * 0.5), 0.7);
    }

    vec4 baseColor = texture2D(baseTexture, vUv);
    gl_FragColor = vec4(clamp(color, 0.0, 1.0), baseColor.a);
}
`; 