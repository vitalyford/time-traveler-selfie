# Age Transformation Vision App

A creative photo analysis tool that uses AI to imagine how someone might have looked or will look at different ages based on their uploaded photo.

**Experience Qualities**: 
1. **Intuitive** - Simple upload and age input with immediate, engaging results
2. **Secure** - Client-side only processing with no data storage or API key persistence
3. **Playful** - Fun, imaginative descriptions that spark curiosity and conversation

**Complexity Level**: Light Application (multiple features with basic state)
- Combines photo upload, API integration, and dynamic content generation while maintaining simplicity

## Essential Features

### API Key Input
- **Functionality**: Secure text input for Gemini API key
- **Purpose**: Enable AI analysis while keeping credentials client-side only
- **Trigger**: User visits app for first time
- **Progression**: Landing → API key prompt → Input validation → Store in memory → Enable features
- **Success criteria**: Key accepted, features unlock, no persistence beyond session

### Photo Upload
- **Functionality**: Drag-and-drop or click-to-upload image selection
- **Purpose**: Provide source material for AI age analysis
- **Trigger**: User clicks upload area or drags image
- **Progression**: Upload prompt → File selection → Preview display → Enable analysis
- **Success criteria**: Image displays correctly, file size within limits, format supported

### Age Input & Analysis
- **Functionality**: Number input for target age with AI-powered description generation
- **Purpose**: Generate creative age transformation descriptions
- **Trigger**: User enters age after uploading photo
- **Progression**: Age entry → API call → Loading state → Results display → Option to try new age
- **Success criteria**: Meaningful, creative descriptions generated quickly with smooth UX

### Error Handling
- **Functionality**: Comprehensive error states with helpful guidance
- **Purpose**: Guide users through common issues without frustration
- **Trigger**: Invalid API key, network issues, unsupported files, or API errors
- **Progression**: Error detection → Clear messaging → Suggested solutions → Retry options
- **Success criteria**: Users understand what went wrong and how to fix it

## Edge Case Handling
- **Invalid API Key**: Clear error with link to Gemini API documentation
- **Large Files**: File size limits with compression suggestions
- **Network Issues**: Retry functionality with offline detection
- **Unsupported Formats**: Format guidance with conversion suggestions
- **API Rate Limits**: Graceful degradation with usage tips

## Design Direction
The design should feel modern and sophisticated with a touch of wonder - clean lines and subtle animations that make the AI transformation process feel magical rather than clinical.

## Color Selection
Complementary (opposite colors) - Using deep purple and warm gold to create an elegant, premium feel that suggests transformation and possibility.

- **Primary Color**: Deep Purple (oklch(0.35 0.15 285)) - Communicates sophistication and AI technology
- **Secondary Colors**: Warm whites and soft grays for clean, minimal backgrounds
- **Accent Color**: Golden Yellow (oklch(0.80 0.12 85)) - Highlights important actions and creates warmth
- **Foreground/Background Pairings**: 
  - Background (Pure White oklch(1 0 0)): Dark Purple text (oklch(0.25 0.15 285)) - Ratio 12.3:1 ✓
  - Card (Light Gray oklch(0.98 0.02 285)): Dark Purple text (oklch(0.25 0.15 285)) - Ratio 11.8:1 ✓
  - Primary (Deep Purple oklch(0.35 0.15 285)): White text (oklch(1 0 0)) - Ratio 8.9:1 ✓
  - Accent (Golden Yellow oklch(0.80 0.12 85)): Dark Purple text (oklch(0.25 0.15 285)) - Ratio 4.7:1 ✓

## Font Selection
Clean, modern sans-serif typefaces that convey trustworthiness and innovation while remaining highly readable across all devices.

- **Typographic Hierarchy**: 
  - H1 (App Title): Inter Bold/32px/tight letter spacing
  - H2 (Section Headers): Inter SemiBold/24px/normal spacing  
  - Body (Instructions): Inter Regular/16px/relaxed line height
  - Labels (Form Elements): Inter Medium/14px/tight spacing
  - Captions (Helper Text): Inter Regular/12px/normal spacing

## Animations
Subtle, purposeful animations that guide attention and provide feedback without overwhelming the core functionality - smooth transitions that feel responsive and premium.

- **Purposeful Meaning**: Gentle fade-ins for results, smooth hover states for interactive elements, loading animations that suggest AI "thinking"
- **Hierarchy of Movement**: Photo upload gets the most animation attention, followed by results display, with minimal motion on secondary elements

## Component Selection
- **Components**: Card for main content areas, Button for primary actions, Input for API key and age, Alert for error states, Badge for file format indicators
- **Customizations**: Custom photo upload zone with drag-and-drop styling, custom loading states for AI processing
- **States**: Hover effects on upload zone, loading spinners during API calls, success/error color changes for form validation
- **Icon Selection**: Upload, Camera, Sparkles for magic/AI, AlertCircle for errors, Eye for results
- **Spacing**: Consistent 4-unit grid system using Tailwind's spacing scale (16px, 24px, 32px base intervals)
- **Mobile**: Single column layout with full-width cards, larger touch targets for upload, collapsible API key section