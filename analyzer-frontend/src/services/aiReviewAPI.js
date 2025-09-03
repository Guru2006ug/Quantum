// Direct Gemini API integration for quantum circuit analysis
import { GoogleGenerativeAI } from '@google/generative-ai';

class AIReviewAPI {
  constructor() {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('Gemini API key not found. Please set VITE_GEMINI_API_KEY in your .env.local file');
      this.genAI = null;
      return;
    }
    
    try {
      this.genAI = new GoogleGenerativeAI(apiKey);
      this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    } catch (error) {
      console.error('Failed to initialize Gemini API:', error);
      this.genAI = null;
    }
  }

  static async generateReview(prompt) {
    const instance = new AIReviewAPI();
    return await instance._generateReview(prompt);
  }

  async _generateReview(prompt) {
    if (!this.genAI || !this.model) {
      throw new Error('Gemini API not configured. Please add VITE_GEMINI_API_KEY to your .env.local file');
    }

    try {
      // Enhanced prompt with quantum computing context
      const enhancedPrompt = `
You are a quantum computing expert and educator analyzing quantum circuits from an educational platform.

${prompt}

Please provide your analysis in a well-structured format with clear sections. Focus on:
- Technical accuracy with detailed explanations
- Educational value for quantum computing students
- Practical suggestions for circuit improvement
- Clear explanations of quantum mechanical concepts
- Actionable recommendations

Use markdown formatting for better readability with clear headers and sections.
`;

      const result = await this.model.generateContent(enhancedPrompt);
      const response = await result.response;
      const text = response.text();

      return {
        success: true,
        review: text,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Gemini API Error:', error);
      
      let errorMessage = 'Failed to generate AI review';
      if (error.message?.includes('API_KEY') || error.message?.includes('Invalid key')) {
        errorMessage = 'Invalid Gemini API key. Please check your API key configuration.';
      } else if (error.message?.includes('quota') || error.message?.includes('billing')) {
        errorMessage = 'API quota exceeded or billing issue. Please check your Google Cloud account.';
      } else if (error.message?.includes('blocked') || error.message?.includes('safety')) {
        errorMessage = 'Content was blocked by safety filters. Try with a different circuit.';
      }

      throw new Error(errorMessage);
    }
  }

  static async analyzeCircuit(circuitData) {
    const instance = new AIReviewAPI();
    const prompt = instance.createQuantumAnalysisPrompt(circuitData);
    return await instance._generateReview(prompt);
  }

  static async checkHealth() {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    
    if (!apiKey) {
      return { 
        status: 'error', 
        geminiConfigured: false,
        message: 'API key not configured' 
      };
    }

    try {
      const instance = new AIReviewAPI();
      if (!instance.genAI) {
        return { 
          status: 'error', 
          geminiConfigured: false,
          message: 'Failed to initialize Gemini API' 
        };
      }

      // Simple test call
      const testResult = await instance.model.generateContent('Hello, respond with "API Working"');
      const response = await testResult.response;
      const text = response.text();
      
      return { 
        status: 'healthy', 
        geminiConfigured: true,
        message: 'AI service ready',
        testResponse: text.trim()
      };
    } catch (error) {
      return { 
        status: 'error', 
        geminiConfigured: true,
        message: error.message || 'API connection failed'
      };
    }
  }

  // Generate comprehensive quantum analysis prompt
  createQuantumAnalysisPrompt(analysisData) {
    const { circuit, qubits, numQubits } = analysisData;
    
    // Extract circuit details
    const { num_qubits, gates, initial_state } = circuit;
    const totalGates = gates.length;
    const gateTypes = [...new Set(gates.map(g => g.type))];
    const hasEntanglement = gates.some(g => g.type === 'CNOT');

    // Generate individual qubit descriptions
    const generateQubitDescriptions = () => {
      const descriptions = [];
      for (let i = 0; i < num_qubits; i++) {
        const initialBit = initial_state[i] || '0';
        const qubitData = qubits.find(q => q.id === i);
        const blochCoords = qubitData ? qubitData.blochCoordinates : { x: 0, y: 0, z: initialBit === '0' ? 1 : -1 };
        
        descriptions.push(`- **Qubit ${i}**: 
  - Starts in state |${initialBit}⟩ (${initialBit === '0' ? 'ground state - like a coin showing heads' : 'excited state - like a coin showing tails'})
  - Final Bloch coordinates: (x=${blochCoords.x.toFixed(3)}, y=${blochCoords.y.toFixed(3)}, z=${blochCoords.z.toFixed(3)})
  - Purity: ${qubitData ? qubitData.purity.toFixed(3) : '1.000'} (${qubitData && qubitData.purity < 0.99 ? 'entangled with other qubits!' : 'pure quantum state'})`);
      }
      return descriptions.join('\n');
    };

    // Generate gate analysis for each gate
    const generateGateAnalysis = () => {
      return gates.map((gate, index) => {
        switch(gate.type) {
          case 'H':
            return `**Step ${index + 1}: Hadamard (H) Gate on Qubit ${gate.qubit}**
The H gate is like a magical coin spinner! It takes qubit ${gate.qubit} and puts it into superposition.
- Before: Qubit ${gate.qubit} was in state |${initial_state[gate.qubit]}⟩
- After: Qubit ${gate.qubit} is now in a 50-50 mix of |0⟩ and |1⟩ states
- Mathematical effect: H|${initial_state[gate.qubit]}⟩ = (|0⟩ ${initial_state[gate.qubit] === '0' ? '+' : '-'} |1⟩)/√2
- Bloch sphere: The qubit moves from the ${initial_state[gate.qubit] === '0' ? 'north pole (top)' : 'south pole (bottom)'} to the equator`;

          case 'CNOT':
            return `**Step ${index + 1}: CNOT Gate (Control: ${gate.control}, Target: ${gate.target})**
The CNOT gate creates quantum entanglement - it's like connecting two magic coins!
- Control qubit: Qubit ${gate.control} (if this is |1⟩, it flips the target)
- Target qubit: Qubit ${gate.target} (gets flipped only if control is |1⟩)
- This creates "spooky" connections between the qubits
- Entanglement effect: The qubits become correlated - measuring one affects the other!`;

          case 'X':
            return `**Step ${index + 1}: X Gate (Pauli-X) on Qubit ${gate.qubit}**
The X gate is like flipping a coin! It changes |0⟩ to |1⟩ and |1⟩ to |0⟩.
- Before: Qubit ${gate.qubit} in some state
- After: The state is flipped (0↔1)
- Bloch sphere: The qubit flips from north to south pole (or vice versa)`;

          case 'Z':
            return `**Step ${index + 1}: Z Gate (Pauli-Z) on Qubit ${gate.qubit}**
The Z gate adds a phase shift - like adding a secret code to the |1⟩ state.
- |0⟩ stays |0⟩ 
- |1⟩ becomes -|1⟩ (gets a negative sign)
- Bloch sphere: The qubit rotates around the z-axis`;

          default:
            return `**Step ${index + 1}: ${gate.type} Gate**
This gate performs a specific quantum operation on the qubits.`;
        }
      }).join('\n\n');
    };

    // Generate initial state vector explanation
    const generateInitialStateExplanation = () => {
      const totalStates = Math.pow(2, num_qubits);
      const stateVector = [];
      
      for (let i = 0; i < totalStates; i++) {
        const binaryState = i.toString(2).padStart(num_qubits, '0');
        stateVector.push(binaryState === initial_state ? '1' : '0');
      }

      return `Our ${num_qubits}-qubit system starts in state |${initial_state}⟩, which looks like:
|ψ₀⟩ = |${initial_state}⟩ = [${stateVector.join(', ')}]ᵀ

This means:
${Array.from({length: totalStates}, (_, i) => {
  const binaryState = i.toString(2).padStart(num_qubits, '0');
  const probability = binaryState === initial_state ? '100%' : '0%';
  return `- |${binaryState}⟩ state: ${probability} probability`;
}).join('\n')}`;
    };

    return `
# QUANTUM CIRCUIT STEP-BY-STEP EDUCATIONAL ANALYSIS

You are explaining quantum computing to an 8th grade student who is curious about science. Use simple language, analogies, and show all mathematical steps clearly.

## 🔬 What We're Analyzing
- **Circuit Type**: A quantum circuit with ${num_qubits} qubit${num_qubits > 1 ? 's' : ''}
- **Starting State**: All qubits begin in state |${initial_state}⟩ 
- **Gates Applied**: ${totalGates} quantum gates (${gateTypes.join(', ')})
- **Circuit Classification**: ${hasEntanglement ? 'Entangling Circuit (creates quantum connections!)' : 'Single-qubit Circuit (works on individual qubits)'}

## 📊 Meet Your Qubits
${generateQubitDescriptions()}

## 🧮 Step-by-Step Math: The Magic of Matrices

${generateInitialStateExplanation()}

## 🔄 Gate-by-Gate Journey
${generateGateAnalysis()}

## 🎭 Final State Analysis

After applying all ${totalGates} gates, your quantum system has evolved!

**Key Insights:**
- The quantum state has been transformed through ${totalGates} operations
- ${gates.some(g => g.type === 'H') ? 'Superposition has been created (qubits can be 0 and 1 simultaneously!)' : 'The qubits remain in definite states'}
- ${hasEntanglement ? 'Quantum entanglement has been established (qubits are now mysteriously connected!)' : 'No entanglement - qubits remain independent'}

**Bloch Sphere Analysis:**
${qubits.map(qubit => 
  `- Qubit ${qubit.id}: Located at (${qubit.blochCoordinates.x.toFixed(3)}, ${qubit.blochCoordinates.y.toFixed(3)}, ${qubit.blochCoordinates.z.toFixed(3)}) on the Bloch sphere`
).join('\n')}

**What This Means:**
If we measured these qubits right now, we would get ${hasEntanglement ? 'correlated' : 'independent'} results! ${hasEntanglement ? 'The entangled qubits will always give related measurements - if one is 0, the other follows a pattern!' : 'Each qubit can be measured independently.'}

## 🔬 Why This Circuit Matters

This ${num_qubits}-qubit circuit demonstrates:
- ${gates.some(g => g.type === 'H') ? 'Quantum superposition (being in multiple states at once)' : 'Classical-like quantum operations'}
- ${hasEntanglement ? 'Quantum entanglement (mysterious quantum connections)' : 'Independent qubit operations'}
- Real quantum mechanical principles that power quantum computers!

**Real-world applications:**
- Quantum computing algorithms
- ${hasEntanglement ? 'Quantum cryptography and secure communication' : 'Basic quantum information processing'}
- Understanding the fundamental nature of reality!

## 🎯 Key Takeaways for Students

1. **Qubits are magical**: They can be in multiple states simultaneously (superposition)
2. **Gates transform qubits**: Each gate changes the quantum state in a specific way
3. **Mathematics rules everything**: Every quantum operation follows precise mathematical laws
4. **${hasEntanglement ? 'Entanglement is real' : 'Individual control is possible'}**: ${hasEntanglement ? 'Qubits can be mysteriously connected across any distance!' : 'We can control each qubit independently!'}
5. **This is the future**: You're learning the science behind quantum computers!

Remember: You've just analyzed a real quantum circuit using the same principles that quantum computers use to solve impossible problems! 🚀

Please explain each step with detailed mathematical calculations, show how the quantum states evolve, and use analogies that an 8th grader can understand. Include specific details about:
- How each gate mathematically transforms the quantum state
- What the Bloch sphere coordinates mean for each qubit
- Why the purity values indicate entanglement
- Step-by-step matrix calculations showing state evolution
`;
  }

  static createQuantumAnalysisPrompt(analysisData) {
    const instance = new AIReviewAPI();
    return instance.createQuantumAnalysisPrompt(analysisData);
  }
}

export default AIReviewAPI;
