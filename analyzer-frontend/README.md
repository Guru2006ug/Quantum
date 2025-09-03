# Quantum State Visualizer with AI Review

An interactive quantum computing visualization platform with AI-powered circuit analysis using Google's Gemini API.

## ✨ Features

### 🔬 Quantum Visualization
- **Interactive Bloch Sphere**: 3D visualization with real-time quantum state representation
- **Multi-Qubit Support**: Handle complex quantum circuits with multiple qubits
- **Real-time Analysis**: Instant calculation of density matrices, purity, and Bloch coordinates
- **Audio-Reactive Mode**: Microphone input affects quantum state visualization

### 🤖 AI-Powered Analysis
- **Circuit Optimization**: Get suggestions for improving gate sequences
- **Quantum State Interpretation**: Detailed explanation of Bloch sphere positions and density matrices  
- **Entanglement Detection**: Identify and analyze quantum correlations
- **Educational Insights**: Learn quantum concepts through AI explanations
- **Performance Recommendations**: Optimize circuits for specific quantum computing goals

### 📊 Circuit Processing
- **JSON Input**: Define quantum circuits in structured JSON format
- **Supported Gates**: H (Hadamard), X, Y, Z, CNOT, I (Identity)
- **Predefined Examples**: Bell State, GHZ State, Superposition circuits
- **Step-by-step Evolution**: Watch quantum states evolve through gate operations

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Google Gemini API key ([Get one here](https://makersuite.google.com/app/apikey))

### Installation

1. **Clone and setup**
   ```bash
   cd analyzer-frontend
   npm install
   ```

2. **Configure AI Service (Optional)**
   ```bash
   # Copy environment template
   cp .env.local.example .env.local
   
   # Add your Gemini API key to .env.local (get from https://makersuite.google.com/app/apikey)
   # VITE_GEMINI_API_KEY=your_actual_api_key_here
   ```

3. **Start the application**
   ```bash
   npm run dev  # Starts on http://localhost:5173
   ```

### Using the AI Review

1. Navigate to the **Visualizer** page
2. Input a quantum circuit in JSON format or use a predefined example
3. Click **"Process Circuit"** to analyze the quantum states
4. Click **"Generate AI Review"** to get comprehensive AI analysis
5. Explore the detailed recommendations and explanations

## 📖 Example Usage

### Basic Circuit Input
```json
{
  "num_qubits": 2,
  "gates": [
    {"type": "H", "qubit": 0},
    {"type": "CNOT", "control": 0, "target": 1}
  ],
  "initial_state": "00"
}
```

### What You Get
- **Visual Analysis**: 3D Bloch sphere for each qubit
- **Mathematical Details**: Density matrices, purity, trace values
- **AI Insights**: Optimization suggestions, quantum concept explanations
- **Educational Value**: Learn quantum mechanics through interactive exploration

## 🛠 Technology Stack

- **Frontend**: React 19, Three.js, React Three Fiber, Google Gemini API
- **3D Graphics**: WebGL-accelerated quantum state visualization
- **AI Integration**: Direct Google Gemini API integration for quantum circuit analysis
- **Build Tool**: Vite with SWC for fast development

## 📁 Project Structure

```
analyzer-frontend/
├── src/
│   ├── components/
│   │   ├── BlochSphere.jsx      # 3D quantum visualization
│   │   ├── AIReview.jsx         # AI analysis interface
│   │   └── ...
│   ├── pages/
│   │   ├── Visualizer.jsx       # Main circuit analysis
│   │   ├── Education.jsx        # Learning resources
│   │   └── ...
│   └── services/
│       └── aiReviewAPI.js       # Direct Gemini API integration
└── AI_SETUP_GUIDE.md           # Detailed setup instructions
```

## 🔧 Configuration

### Environment Variables

**Frontend** (`.env.local`):
```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here
VITE_APP_NAME=Quantum State Visualizer
```

⚠️ **Note**: The AI Review feature is optional. The visualizer works fully without it, but adding the Gemini API key enables AI-powered quantum circuit analysis.

## 🎯 AI Analysis Features

The AI review provides comprehensive analysis including:

- **Circuit Architecture**: Gate sequence optimization and efficiency analysis
- **Quantum Mechanics**: Physical interpretation of quantum states
- **Entanglement Analysis**: Detection and explanation of quantum correlations  
- **Performance Optimization**: Suggestions for improving circuit fidelity
- **Educational Insights**: Quantum concepts and learning opportunities
- **Application Guidance**: Real-world use cases and algorithm connections

## 🔍 Troubleshooting

### Common Issues

**No AI Analysis**
- Add your Gemini API key to `.env.local` file
- Restart the development server
- Process a circuit first before requesting AI review

**Build Errors**
- Ensure Node.js 18+ is installed
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`

**API Key Issues**
- Get a free API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
- Ensure billing is enabled if required
- Check API quotas and usage limits

## 🚀 Deployment

### Frontend
```bash
npm run build
# Deploy dist/ folder to your hosting platform
# Set VITE_GEMINI_API_KEY as environment variable on your hosting service
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- Google Gemini API for AI-powered analysis
- Three.js community for 3D visualization tools
- React ecosystem for modern web development
- Quantum computing community for educational inspiration

---

**Transform your quantum computing learning with AI-powered insights! 🧠⚛️**
