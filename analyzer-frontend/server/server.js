import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Gemini review endpoint
app.post('/api/gemini-review', async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'Gemini API key not configured' });
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Enhanced prompt for quantum computing analysis
    const enhancedPrompt = `
You are a quantum computing expert and educator analyzing quantum circuits from an educational platform. 

${prompt}

Please provide your analysis in a well-structured format with clear sections. Focus on:
- Technical accuracy
- Educational value
- Practical suggestions
- Clear explanations of quantum concepts
- Actionable recommendations

Use markdown formatting for better readability.
`;

    const result = await model.generateContent(enhancedPrompt);
    const response = await result.response;
    const text = response.text();

    res.json({
      success: true,
      review: text,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Gemini API Error:', error);
    
    let errorMessage = 'Failed to generate AI review';
    if (error.message?.includes('API_KEY')) {
      errorMessage = 'Invalid or missing Gemini API key';
    } else if (error.message?.includes('quota')) {
      errorMessage = 'API quota exceeded. Please try again later.';
    } else if (error.message?.includes('network')) {
      errorMessage = 'Network error. Please check your connection.';
    }

    res.status(500).json({
      success: false,
      error: errorMessage,
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    geminiConfigured: !!process.env.GEMINI_API_KEY
  });
});

// Circuit analysis endpoint with enhanced prompting
app.post('/api/analyze-circuit', async (req, res) => {
  try {
    const { circuitData } = req.body;

    if (!circuitData) {
      return res.status(400).json({ error: 'Circuit data is required' });
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Create comprehensive analysis prompt
    const analysisPrompt = createComprehensivePrompt(circuitData);

    const result = await model.generateContent(analysisPrompt);
    const response = await result.response;
    const text = response.text();

    res.json({
      success: true,
      analysis: text,
      circuitInfo: {
        numQubits: circuitData.numQubits,
        numGates: circuitData.circuit?.gates?.length || 0,
        hasEntanglement: circuitData.circuit?.gates?.some(g => g.type === 'CNOT') || false
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Circuit Analysis Error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze circuit',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

function createComprehensivePrompt(circuitData) {
  const { circuit, qubits, numQubits } = circuitData;
  
  const totalGates = circuit?.gates?.length || 0;
  const gateTypes = circuit?.gates ? [...new Set(circuit.gates.map(g => g.type))] : [];
  const hasEntanglement = circuit?.gates?.some(g => g.type === 'CNOT') || false;
  
  const avgPurity = qubits?.length ? qubits.reduce((sum, q) => sum + q.purity, 0) / qubits.length : 0;

  return `
# QUANTUM CIRCUIT ANALYSIS REQUEST

## Circuit Overview
- **Qubits**: ${numQubits}
- **Total Gates**: ${totalGates}
- **Gate Types**: ${gateTypes.join(', ') || 'None'}
- **Initial State**: |${circuit?.initial_state || 'Unknown'}⟩
- **Entanglement Present**: ${hasEntanglement ? 'Yes' : 'No'}
- **Average Purity**: ${avgPurity.toFixed(4)}

## Detailed Quantum State Information
${qubits?.map((qubit, i) => `
### Qubit ${i}
- **Bloch Coordinates**: (${qubit.blochCoordinates.x.toFixed(4)}, ${qubit.blochCoordinates.y.toFixed(4)}, ${qubit.blochCoordinates.z.toFixed(4)})
- **Density Matrix**: 
  \`\`\`
  [${qubit.densityMatrix[0].map(x => x.toFixed(4)).join(', ')}]
  [${qubit.densityMatrix[1].map(x => x.toFixed(4)).join(', ')}]
  \`\`\`
- **Purity**: ${qubit.purity.toFixed(4)}
- **Trace**: ${qubit.trace.toFixed(4)}
`).join('') || 'No qubit data available'}

## Gate Sequence
${circuit?.gates?.map((gate, i) => {
  let desc = `${i + 1}. **${gate.type}**`;
  if (gate.qubit !== undefined) desc += ` → Qubit ${gate.qubit}`;
  if (gate.control !== undefined) desc += ` → Control: ${gate.control}, Target: ${gate.target}`;
  return desc;
}).join('\n') || 'No gates specified'}

---

## Analysis Request

As a quantum computing expert, please provide a comprehensive analysis covering:

### 1. 🔍 Circuit Structure Analysis
- Evaluate gate sequence efficiency and logical flow
- Identify any redundant or unnecessary operations
- Suggest optimizations or alternative implementations

### 2. 📊 Quantum State Interpretation  
- Explain the physical meaning of Bloch sphere positions
- Interpret density matrices and their quantum significance
- Analyze purity values and their implications

### 3. 🔗 Entanglement & Correlations
- Identify entanglement patterns between qubits
- Explain quantum correlations present in the system
- Discuss quantum information content and distribution

### 4. ⚡ Performance Recommendations
- Suggest circuit depth optimizations
- Identify potential noise or error sources
- Recommend improvements for specific quantum computing goals

### 5. 🎓 Educational Insights
- Highlight key quantum concepts demonstrated
- Explain interesting quantum phenomena
- Suggest learning exercises or modifications

### 6. 🚀 Applications & Extensions
- Identify potential use cases for this circuit
- Discuss relevance to quantum algorithms
- Propose extensions for advanced implementations

### 7. ✅ Technical Validation
- Verify mathematical correctness of quantum states
- Check density matrix properties and normalization
- Validate Bloch sphere coordinate accuracy

Please format your response with clear sections, technical details, and educational explanations suitable for quantum computing students and researchers.
`;
}

app.listen(PORT, () => {
  console.log(`🚀 Quantum AI Review Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🤖 Gemini API: ${process.env.GEMINI_API_KEY ? '✓ Configured' : '✗ Not configured'}`);
});
