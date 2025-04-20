// shaders/uberCardEffect.ts

// --- Vertex Shader (Common) ---
export const vertexShader = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying float vTiltAngle; // Needed for Foil

void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalMatrix * normal;
    
    // Calculate tilt angle (approximation, same as foilCard.ts)
    vTiltAngle = atan(modelMatrix[1][0], modelMatrix[0][0]);
    
    gl_Position = projectionMatrix * mvPosition;
}
`;

// --- Fragment Shader (Combined Effects) ---
export const fragmentShader = `
uniform sampler2D baseTexture;
uniform sampler2D stickerTexture;
uniform bool hasStickerTexture;
uniform float time;
uniform bool isNegative;
uniform bool isCorrupted;
uniform bool isFoiled;
uniform bool isCharged;
uniform bool isDisabled;
uniform int effectOrder[4]; // 0 = none, 1 = negative, 2 = corrupted, 3 = foiled, 4 = charged
uniform float cardId; // Add cardId uniform

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying float vTiltAngle; // From vertex shader

// --- Utility Functions (Consolidated) ---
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

vec3 hsv2rgb(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

// Add function to get unique time per card
float getUniqueTime(float baseTime, float offset) {
    return baseTime + offset * 0.01;
}

// --- Effect Helper Functions ---

// From negativeCard / foilCard (Water Distortion)
vec2 getWaterDistortion(vec2 uv, float t) {
  // Use different parameters than foil distortion maybe?
  float distortionX = sin(uv.y * 4.0 + t * 0.5) * 0.008 +
                   sin(uv.y * 8.0 + t * 0.7) * 0.004;
  float distortionY = sin(uv.x * 3.5 + t * 0.6) * 0.008 +
                   sin(uv.x * 7.0 + t * 0.8) * 0.004;
  return vec2(distortionX, distortionY);
}

// From foilCard (Holo Color)
vec3 getHoloColor(vec2 uv, float t, float angle, float tilt) {
    float baseHue = uv.x * 2.0 + uv.y * 1.0 + t * 0.1 + tilt * 3.0 + angle * 1.5;
    float hueNoise = noise(uv * 5.0 + t * 0.05) * 0.5; 
    float finalHue = baseHue + hueNoise;
    float saturation = 0.8 + noise(uv * 2.0 - t * 0.1) * 0.2;
    float valueNoise = noise(uv * 8.0 + t * 0.2);
    float brightness = 0.6 + valueNoise * 0.4 + pow(angle, 2.5) * 0.5; 
    return hsv2rgb(vec3(mod(finalHue, 1.0), saturation, clamp(brightness, 0.5, 1.2)));
}

// --- Effect Application Functions ---
vec4 applyNegativeEffect(vec4 color, vec2 uv) {
    float uniqueTime = getUniqueTime(time, cardId);
    vec2 distortion = getWaterDistortion(uv, uniqueTime);
    vec2 currentUv = uv + distortion;
    
    vec3 processedColor = vec3(1.0) - color.rgb;
    
    // Add subtle water tint with unique timing
    vec3 waterTint = vec3(0.2, 0.4, 0.7);
    float ripple = sin(length(uv - 0.5) * 5.0 - uniqueTime * 1.0) * 0.5 + 0.5;
    ripple *= 0.1;
    processedColor = mix(processedColor, waterTint, ripple);
    
    return vec4(processedColor, color.a);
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

vec4 applyCorruptedEffect(vec4 color, vec2 uv) {
    // --- Glitch Parameters with unique timing ---
    float uniqueTime = getUniqueTime(time, cardId);
    float glitchTime = uniqueTime * 1.2;
    vec2 glitchUv = uv;
    
    // Large block glitch distortions - with unique timing
    float blockSize = 15.0 + sin(glitchTime + cardId * 0.1) * 5.0;
    vec2 blockPos = floor(glitchUv * blockSize) / blockSize;
    float blockNoise = noise(blockPos + floor(glitchTime * 0.8 + cardId));
    
    // Horizontal glitch slices - unique per card
    float sliceY = floor(glitchUv.y * 20.0);
    float sliceNoise = noise(vec2(sliceY, floor(glitchTime * 2.0 + cardId * 0.5)));
    
    // Apply major glitch displacements with unique timing
    if (sliceNoise > 0.92) {
        glitchUv.x += (sliceNoise - 0.92) * 1.0;
        
        float rgSplit = sin(glitchTime * 2.0 + cardId * 0.2) * 0.05;
        float gbSplit = cos(glitchTime * 1.5 + cardId * 0.3) * 0.05;
        
        color.r = texture2D(baseTexture, glitchUv + vec2(rgSplit, 0.0)).r;
        color.g = texture2D(baseTexture, glitchUv + vec2(-rgSplit * 0.5, gbSplit * 0.5)).g;
        color.b = texture2D(baseTexture, glitchUv + vec2(0.0, -gbSplit)).b;
    }
    
    // Random block inversions - unique per card
    if (blockNoise > 0.95) {
        color.rgb = mix(color.rgb, 1.0 - color.rgb, 0.7);
    }
    
    // Digital noise and artifacts - unique per card
    float staticNoise = noise(glitchUv * 80.0 + glitchTime * 5.0 + cardId);
    if (staticNoise > 0.97) {
        color.rgb = mix(color.rgb, vec3(staticNoise), 0.5);
    }
    
    // Scan line interference - unique phase per card
    float scanLine = sin(glitchUv.y * 80.0 + glitchTime * 3.0 + cardId * 0.5);
    color.rgb += scanLine * 0.05;
    
    // Random color channel misalignment - unique timing
    if (noise(vec2(floor(glitchTime * 1.5 + cardId), 0.0)) > 0.9) {
        float misalign = sin(glitchTime + cardId * 0.2) * 0.05;
        vec3 originalColor = color.rgb;
        color.r = texture2D(baseTexture, glitchUv + vec2(misalign, 0.0)).r;
        color.b = texture2D(baseTexture, glitchUv - vec2(misalign, 0.0)).b;
        color.rgb = mix(originalColor, color.rgb, 0.7);
    }
    
    // Vertical tearing - unique per card
    float tearNoise = noise(vec2(cardId * 0.1, floor(glitchTime * 2.0)));
    if (tearNoise > 0.93) {
        float tearOffset = (tearNoise - 0.93) * 1.0;
        vec2 tearUv = glitchUv;
        tearUv.x += sin(glitchUv.y * 8.0 + glitchTime + cardId) * tearOffset;
        vec4 tearColor = texture2D(baseTexture, tearUv);
        color = mix(color, tearColor, 0.8);
    }
    
    // Random bright digital artifacts - unique per card
    if (staticNoise > 0.985) {
        vec2 glitchPos = floor(glitchUv * 40.0) / 40.0;
        float brightArtifact = noise(glitchPos + glitchTime + cardId);
        color.rgb = mix(color.rgb, vec3(1.0), brightArtifact * 0.4);
    }
    
    // Chromatic aberration waves - unique phase per card
    float waveIntensity = sin(glitchTime * 0.3 + cardId * 0.2) * 0.5 + 0.5;
    float aberration = sin(glitchUv.y * 15.0 + glitchTime + cardId * 0.3) * 0.01 * waveIntensity;
    color.r += aberration;
    color.b -= aberration;
    
    return vec4(clamp(color.rgb, 0.0, 1.0), color.a);
}

vec4 applyFoiledEffect(vec4 color, vec2 uv) {
    float uniqueTime = getUniqueTime(time, cardId);
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    float viewAngleFactor = 1.0 - abs(dot(normal, viewDir));
    float fresnel = pow(viewAngleFactor, 3.0);
    float absTilt = abs(vTiltAngle) * 2.0;
    float tiltStrength = smoothstep(0.0, 0.4, absTilt);

    vec3 holoColor = getHoloColor(uv, uniqueTime, viewAngleFactor, vTiltAngle);
    float sparkleNoise = noise(uv * 40.0 + uniqueTime * 0.3 + cardId);
    float sparkles = pow(sparkleNoise, 15.0) * (0.8 + fresnel * 0.5);
    vec3 sparkleColor = vec3(sparkles);

    float baseIntensityNoise = noise(uv * 10.0 - uniqueTime * 0.15 + cardId * 0.2);
    float foilIntensity = 0.3 + baseIntensityNoise * 0.3 + fresnel * 0.5 + tiltStrength * 0.2;
    foilIntensity = clamp(foilIntensity, 0.1, 0.8);
    vec3 foilEffect = (holoColor + sparkleColor) * foilIntensity;

    float luminance = dot(color.rgb, vec3(0.299, 0.587, 0.114));
    vec3 screenBlend = 1.0 - (1.0 - color.rgb) * (1.0 - (foilEffect * 1.5 + sparkles * 0.5));
    vec3 additiveBlend = color.rgb + foilEffect + sparkles * 0.3;
    vec3 processedColor = mix(additiveBlend, screenBlend, luminance);

    float grain = noise(uv * 80.0 + cardId) * 0.05;
    processedColor += grain;
    
    return vec4(clamp(processedColor, 0.0, 1.5), color.a);
}

// Add electrical effect function
vec4 applyChargedEffect(vec4 color, vec2 uv) {
    float uniqueTime = getUniqueTime(time, cardId);
    vec2 chargedUv = uv;
    
    // Calculate distance from card edge
    vec2 centered = abs(chargedUv - 0.5) * 2.0;
    float distanceFromEdge = max(centered.x, centered.y);
    float borderMask = smoothstep(0.8, 0.95, distanceFromEdge);
    float innerBorderMask = smoothstep(0.75, 0.85, distanceFromEdge);
    
    // If not in border area, return original color
    if (borderMask < 0.01 && innerBorderMask < 0.01) {
        return color;
    }
    
    // Create electric arcs with outlines (only on border)
    float arcNoise = noise(chargedUv * 15.0 + uniqueTime * 3.0);
    float arcPattern = sin(chargedUv.y * 60.0 + uniqueTime * 4.0 + arcNoise * 10.0);
    float arcOutline = smoothstep(0.7, 0.8, abs(arcPattern)) * borderMask;
    
    // Create lightning bolts with outlines (only on border)
    float boltTime = floor(uniqueTime * 5.0);
    float boltNoise = noise(vec2(chargedUv.x * 10.0 + boltTime, chargedUv.y * 10.0));
    float bolt = step(0.6, boltNoise) * step(0.95, sin(chargedUv.y * 40.0 + arcNoise * 15.0)) * borderMask;
    float boltOutline = smoothstep(0.55, 0.6, boltNoise) * step(0.94, sin(chargedUv.y * 40.0 + arcNoise * 15.0)) * borderMask;
    
    // Enhanced electric glow with less intensity (only on border)
    float glow = sin(uniqueTime * 2.0) * 0.3 + 0.5;
    vec3 electricColor = vec3(0.3, 0.7, 1.0); // More saturated blue
    vec3 boltColor = vec3(0.6, 0.8, 1.0); // Slightly darker bolt color
    vec3 outlineColor = vec3(0.1, 0.1, 0.3); // Dark blue outline
    
    // Start with original color
    vec3 chargedColor = color.rgb;
    
    // Add border glow
    float borderGlow = borderMask * glow;
    chargedColor = mix(chargedColor, electricColor, borderGlow * 0.4);
    
    // Add inner border glow
    float innerGlow = innerBorderMask * glow * 0.5;
    chargedColor = mix(chargedColor, electricColor * 0.5, innerGlow);
    
    // Add arcs with outlines (only on border)
    float arcIntensity = pow(abs(arcPattern), 2.0) * 0.5 * borderMask;
    chargedColor = mix(chargedColor, outlineColor, arcOutline * 0.7); // Add dark outline first
    chargedColor = mix(chargedColor, electricColor, arcIntensity * 0.4); // Then add arc effect
    
    // Add lightning bolts with outlines (only on border)
    chargedColor = mix(chargedColor, outlineColor, boltOutline * 0.8); // Add dark outline
    chargedColor = mix(chargedColor, boltColor, bolt * 0.7); // Add bright bolt
    
    // Add pulsing energy effect (only on border)
    float energyPulse = sin(uniqueTime * 3.0) * 0.3 + 0.3;
    chargedColor += electricColor * energyPulse * 0.15 * borderMask;
    
    // Add subtle electric noise with outline (only on border)
    float electricNoise = noise(chargedUv * 25.0 + uniqueTime * 4.0) * borderMask;
    float noiseOutline = step(0.8, electricNoise);
    chargedColor = mix(chargedColor, outlineColor, noiseOutline * 0.3 * energyPulse * borderMask);
    chargedColor += electricColor * electricNoise * 0.08 * energyPulse;
    
    // Add corner bolts
    vec2 corner = step(0.9, centered);
    float isCorner = max(corner.x, corner.y);
    if (isCorner > 0.0) {
        float cornerBolt = step(0.7, noise(chargedUv * 8.0 + uniqueTime * 3.0));
        chargedColor = mix(chargedColor, boltColor, cornerBolt * 0.8);
    }
    
    return vec4(clamp(chargedColor, 0.0, 1.0), color.a);
}

// Add disabled effect function
vec4 applyDisabledEffect(vec4 color, vec2 uv) {
    // Calculate cross pattern
    float crossThickness = 0.05;
    float crossEdgeSoftness = 0.01;
    
    // Diagonal lines for the cross
    float diagonal1 = smoothstep(0.0, crossEdgeSoftness, 
        crossThickness - abs(uv.x - uv.y));
    float diagonal2 = smoothstep(0.0, crossEdgeSoftness, 
        crossThickness - abs(uv.x - (1.0 - uv.y)));
    
    // Combine diagonals for the cross
    float cross = max(diagonal1, diagonal2);
    
    // Create a red tint with the cross pattern
    vec3 redCross = vec3(1.0, 0.0, 0.0);
    vec3 resultColor = mix(color.rgb, redCross, cross * 0.8);
    
    return vec4(resultColor, color.a);
}

void main() {
    vec2 uv = vUv;
    vec4 color = texture2D(baseTexture, uv);
    
    // Apply effects in order
    for(int i = 0; i < 4; i++) {
        if(effectOrder[i] == 1 && isNegative) {
            color = applyNegativeEffect(color, uv);
        } else if(effectOrder[i] == 2 && isCorrupted) {
            color = applyCorruptedEffect(color, uv);
        } else if(effectOrder[i] == 3 && isFoiled) {
            color = applyFoiledEffect(color, uv);
        } else if(effectOrder[i] == 4 && isCharged) {
            color = applyChargedEffect(color, uv);
        }
    }
    
    // Always apply disabled effect last if enabled
    if(isDisabled) {
        color = applyDisabledEffect(color, uv);
    }
    
    // After all effects are applied, composite the sticker texture on top if it exists
    if (hasStickerTexture) {
        vec4 stickerColor = texture2D(stickerTexture, uv);
        color = vec4(mix(color.rgb, stickerColor.rgb, stickerColor.a), max(color.a, stickerColor.a));
    }
    
    gl_FragColor = color;
}
`; 