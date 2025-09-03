// Gemini API integration for quantum circuit analysis
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.VITE_GEMINI_API_KEY || '');

export class GeminiReviewService {
  constructor() {
    this.model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  }

  async generateReview(prompt) {
    try {
      // Enhanced prompt with quantum computing context
      const enhancedPrompt = `
${prompt}

IMPORTANT CONTEXT:
You are analyzing a quantum circuit visualization from an educational quantum computing platform. The users range from students to researchers. Provide insights that are:
- Technically accurate and detailed
- Educational and explanatory
- Practical with actionable suggestions
- Clear about quantum mechanical principles
- Relevant to quantum computing applications

Remember to:
- Explain quantum concepts clearly
- Highlight any interesting quantum phenomena
- Suggest improvements for better quantum operations
- Provide context for educational understanding
- Consider both theoretical and practical aspects

Please format your response with clear sections and detailed explanations.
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
      throw new Error(`Failed to generate AI review: ${error.message}`);
    }
  }

  async analyzeQuantumCircuit(circuitData) {
    const { circuit, qubits, numQubits } = circuitData;

    // Create specialized quantum analysis prompt
    const quantumPrompt = this.createQuantumAnalysisPrompt(circuit, qubits, numQubits);
    
    return await this.generateReview(quantumPrompt);
  }

  createQuantumAnalysisPrompt(circuit, qubits, numQubits) {
    // Calculate some additional metrics for better analysis
    const totalGates = circuit.gates.length;
    const gateTypes = [...new Set(circuit.gates.map(g => g.type))];
    const hasEntanglement = circuit.gates.some(g => g.type === 'CNOT');
    
    // Analyze purity levels
    const avgPurity = qubits.reduce((sum, q) => sum + q.purity, 0) / qubits.length;
    const isPureState = avgPurity > 0.99;
    
    // Analyze Bloch positions
    const blochDistances = qubits.map(q => 
      Math.sqrt(q.blochCoordinates.x**2 + q.blochCoordinates.y**2 + q.blochCoordinates.z**2)
    );

    return `
QUANTUM CIRCUIT COMPREHENSIVE ANALYSIS REQUEST

=== CIRCUIT OVERVIEW ===
- Qubits: ${numQubits}
- Total Gates: ${totalGates}
- Gate Types Used: ${gateTypes.join(', ')}
- Initial State: |${circuit.initial_state}⟩
- Contains Entanglement: ${hasEntanglement ? 'Yes (CNOT detected)' : 'No'}

=== QUANTUM STATE METRICS ===
- Average Purity: ${avgPurity.toFixed(4)} ${isPureState ? '(Pure State)' : '(Mixed State)'}
- Bloch Vector Magnitudes: ${blochDistances.map(d => d.toFixed(3)).join(', ')}

=== DETAILED QUBIT ANALYSIS ===
${qubits.map((qubit, index) => {
  const blochMag = Math.sqrt(qubit.blochCoordinates.x**2 + qubit.blochCoordinates.y**2 + qubit.blochCoordinates.z**2);
  const isOnSphere = Math.abs(blochMag - 1.0) < 0.01;
  
  return `
Qubit ${index}:
- State Vector Position: (${qubit.blochCoordinates.x.toFixed(4)}, ${qubit.blochCoordinates.y.toFixed(4)}, ${qubit.blochCoordinates.z.toFixed(4)})
- Bloch Sphere Distance: ${blochMag.toFixed(4)} ${isOnSphere ? '(On Sphere Surface)' : '(Inside Sphere)'}
- Density Matrix: 
  ρ = [${qubit.densityMatrix[0].map(x => x.toFixed(4)).join('  ')}]
      [${qubit.densityMatrix[1].map(x => x.toFixed(4)).join('  ')}]
- Purity: ${qubit.purity.toFixed(4)} ${qubit.purity > 0.99 ? '(Pure)' : '(Mixed)'}
- Trace: ${qubit.trace.toFixed(4)} ${Math.abs(qubit.trace - 1.0) < 0.01 ? '(Normalized)' : '(Not Normalized!)'}
`;
}).join('')}

=== GATE SEQUENCE ANALYSIS ===
${circuit.gates.map((gate, index) => {
  let gateDesc = `Gate ${index + 1}: ${gate.type}`;
  if (gate.qubit !== undefined) gateDesc += ` on qubit ${gate.qubit}`;
  if (gate.control !== undefined) gateDesc += ` (control: ${gate.control}, target: ${gate.target})`;
  return gateDesc;
}).join('\n')}

=== ANALYSIS REQUIREMENTS ===
Please provide a comprehensive review with the following sections:

## 1. Circuit Structure & Efficiency
- Analyze the gate sequence for redundancies or optimizations
- Evaluate the logical flow and circuit depth
- Suggest alternative implementations if applicable

## 2. Quantum State Interpretation
- Explain the physical meaning of each qubit's position on the Bloch sphere
- Interpret the density matrices and their quantum mechanical significance
- Analyze purity and trace values for physical validity

## 3. Entanglement & Correlations Analysis
- Identify and explain any entanglement present in the system
- Discuss quantum correlations between qubits
- Evaluate the quantum information content

## 4. Performance & Optimization Recommendations
- Suggest gate sequence optimizations
- Identify potential error sources or inefficiencies
- Recommend circuit improvements for specific goals

## 5. Educational Value & Quantum Concepts
- Highlight key quantum concepts demonstrated
- Explain interesting quantum phenomena present
- Suggest learning exercises or circuit modifications

## 6. Practical Applications & Extensions
- Identify potential use cases for this circuit pattern
- Discuss relevance to quantum algorithms
- Suggest extensions for more complex implementations

## 7. Technical Validation
- Verify mathematical correctness of the quantum states
- Check for any anomalies in the density matrices
- Validate Bloch sphere coordinates

Please ensure your analysis is:
- Technically rigorous yet accessible
- Educational and explanatory
- Actionable with specific suggestions
- Grounded in quantum mechanical principles
- Relevant to both learning and research contexts
`;
  }
}

// Export singleton instance
export const geminiReviewService = new GeminiReviewService();
