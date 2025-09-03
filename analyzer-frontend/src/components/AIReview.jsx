import React, { useState, useEffect } from 'react';
import { InlineMath, BlockMath } from 'react-katex';
import 'katex/dist/katex.min.css';
import AIReviewAPI from '../services/aiReviewAPI';

const AIReview = ({ analysisResults, circuitJson }) => {
  const [review, setReview] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);
  const [serviceStatus, setServiceStatus] = useState('unknown');

  // Check service status on component mount
  useEffect(() => {
    checkServiceHealth();
  }, []);

  const checkServiceHealth = async () => {
    try {
      const health = await AIReviewAPI.checkHealth();
      if (health.status === 'healthy' && health.geminiConfigured) {
        setServiceStatus('ready');
      } else if (!health.geminiConfigured) {
        setServiceStatus('no-api-key');
      } else {
        setServiceStatus('error');
      }
    } catch (error) {
      setServiceStatus('error');
    }
  };

  const generateAIReview = async () => {
    if (!analysisResults || !circuitJson) {
      setError('Please process a circuit first to get AI review');
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const circuit = JSON.parse(circuitJson);
      
      // Create comprehensive analysis data
      const analysisData = {
        circuit: circuit,
        qubits: analysisResults.qubits.map(qubit => ({
          id: qubit.id,
          densityMatrix: qubit.densityMatrix,
          blochCoordinates: qubit.blochCoordinates,
          trace: qubit.trace,
          purity: qubit.purity
        })),
        numQubits: analysisResults.num_qubits
      };

      // Generate comprehensive prompt using the API service
      const prompt = AIReviewAPI.createQuantumAnalysisPrompt(analysisData);
      
      // Call the API service
      const result = await AIReviewAPI.generateReview(prompt);
      
      if (result.success) {
        setReview(result.review);
      } else {
        throw new Error(result.error || 'Failed to generate review');
      }
    } catch (err) {
      console.error('AI Review Error:', err);
      setError(err.message || 'Failed to generate AI review. Please check your API configuration and try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const formatReview = (reviewText) => {
    // Unified mathematical expression formatter for consistency - defined at the top
    const formatMathExpression = (text, isListItem = false) => {
      // Enhanced LaTeX cleanup for better mathematical expression handling
      const cleanLatex = (inputText) => {
        return inputText
          .replace(/⊗/g, '\\otimes')
          .replace(/√/g, '\\sqrt')
          .replace(/\|([^⟩]+)⟩\\rangle/g, '|$1\\rangle') // Fix double rangle issue
          .replace(/\|([^⟩]+)⟩/g, '|$1\\rangle')
          .replace(/\|([^⟩]+)\)/g, '|$1\\rangle')
          .replace(/ψ/g, '\\psi')
          .replace(/α/g, '\\alpha')
          .replace(/β/g, '\\beta')
          .replace(/γ/g, '\\gamma')
          .replace(/Φ/g, '\\Phi')
          .replace(/∑/g, '\\sum')
          .replace(/∞/g, '\\infty')
          .replace(/\^T/g, '^T') // Transpose notation
          .replace(/\$([^$]+)\$/g, '$1'); // Remove existing $ delimiters
      };

      // Enhanced detection for mathematical expressions
      const hasMath = (
        (text.includes('|') && text.includes('⟩')) ||
        (text.includes('|') && text.includes('\\rangle')) ||
        text.includes('\\begin{bmatrix}') ||
        text.includes('\\frac') ||
        text.includes('⊗') ||
        text.includes('\\otimes') ||
        text.includes('√') ||
        text.includes('\\sqrt') ||
        text.includes('ψ') ||
        text.includes('α') ||
        text.includes('β') ||
        text.includes('^T') ||
        (text.includes('=') && (text.includes('/') || text.includes('*') || text.includes('+'))) ||
        (text.match(/\[[^\]]*\]/g) && text.match(/\[[^\]]*\]/g).length > 1) ||
        (text.includes('H') && text.includes('=') && text.includes('[')) ||
        text.match(/\([^)]*\/[^)]*\)/) // Fractions in parentheses like (1/√2)
      );

      // Check if it should be displayed as block math (more complex expressions)
      const isBlockMath = (
        text.includes('\\begin{bmatrix}') ||
        text.includes('H ⊗ I') ||
        text.includes('H ⊗') ||
        (text.includes('=') && text.includes('[') && text.includes(']')) ||
        (text.match(/\[[^\]]*\]/g) && text.match(/\[[^\]]*\]/g).length > 2) ||
        (text.length > 50 && hasMath) // Long mathematical expressions
      );

      // Handle complex mathematical expressions as block math
      if (hasMath && isBlockMath && !isListItem) {
        try {
          const cleanedLatex = cleanLatex(text);
          return (
            <div style={{ margin: '16px 0', textAlign: 'center' }}>
              <BlockMath math={cleanedLatex} />
            </div>
          );
        } catch (error) {
          console.warn('BlockMath rendering failed:', error);
          return (
            <div style={{
              background: 'rgba(28, 225, 255, 0.1)',
              border: '1px solid rgba(28, 225, 255, 0.3)',
              borderRadius: '8px',
              padding: '16px',
              margin: '16px 0',
              fontFamily: 'monospace',
              fontSize: '15px',
              color: 'var(--accent)',
              overflowX: 'auto',
              textAlign: 'center'
            }}>
              {text}
            </div>
          );
        }
      }

      // Handle inline mathematical expressions
      if (hasMath) {
        try {
          const cleanedLatex = cleanLatex(text);
          return <InlineMath math={cleanedLatex} />;
        } catch (error) {
          console.warn('InlineMath rendering failed:', error);
          return (
            <code style={{
              background: 'rgba(28, 225, 255, 0.1)',
              padding: '2px 6px',
              borderRadius: '4px',
              fontFamily: 'monospace',
              color: 'var(--accent)'
            }}>
              {text}
            </code>
          );
        }
      }

      // Handle matrices with uniform formatting
      if (text.match(/\[[^\]]*\]/g) && text.match(/\[[^\]]*\]/g).length > 1) {
        const elements = text.match(/\[[^\]]*\]/g);
        if (elements && elements.length > 1) {
          try {
            const matrixContent = elements
              .map(el => el.replace(/[\[\]]/g, ''))
              .join(' \\\\ ');
            
            if (isListItem) {
              return <InlineMath math={`\\begin{bmatrix} ${matrixContent} \\end{bmatrix}`} />;
            } else {
              return (
                <div style={{ margin: '16px 0', textAlign: 'center' }}>
                  <BlockMath math={`\\begin{bmatrix} ${matrixContent} \\end{bmatrix}`} />
                </div>
              );
            }
          } catch (error) {
            return (
              <div style={{
                display: isListItem ? 'inline-flex' : 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                margin: isListItem ? '4px 2px' : '16px 0',
                padding: '12px',
                background: 'rgba(28, 225, 255, 0.1)',
                borderRadius: '8px',
                fontFamily: 'monospace',
                color: 'var(--accent)',
                fontSize: '14px'
              }}>
                {elements.map((element, idx) => (
                  <div key={idx} style={{ margin: '2px 0', textAlign: 'center' }}>
                    {element}
                  </div>
                ))}
              </div>
            );
          }
        }
      }
      
      return text;
    };

    // Format list items with unified mathematical formatting
    const formatListItem = (text) => {
      // Check for mathematical content first
      const mathResult = formatMathExpression(text, true);
      if (mathResult !== text) {
        return mathResult;
      }
      
      // Handle bold text
      if (text.includes('**')) {
        const parts = text.split('**');
        return parts.map((part, idx) => 
          idx % 2 === 1 ? <strong key={idx} style={{ color: 'var(--accent)' }}>{part}</strong> : part
        );
      }
      
      // Handle inline code
      if (text.includes('`') && !text.startsWith('```')) {
        const parts = text.split('`');
        return parts.map((part, idx) => 
          idx % 2 === 1 ? 
            <code key={idx} style={{
              background: 'rgba(28, 225, 255, 0.1)',
              padding: '2px 4px',
              borderRadius: '3px',
              fontFamily: 'monospace',
              fontSize: '13px',
              color: 'var(--accent)'
            }}>{part}</code> : part
        );
      }
      
      return text;
    };

    // Enhanced text formatter that can handle mixed mathematical and regular text
    const formatText = (text) => {
      // Split text into segments that might contain math vs regular text
      const processMixedContent = (inputText) => {
        // Patterns that indicate mathematical content
        const mathPatterns = [
          /\|[^⟩]+⟩(\\rangle)?/g, // Quantum states
          /H\s*[⊗=]\s*[^,]+/g,     // Hadamard expressions
          /\([^)]*\/[^)]*√[^)]*\)/g, // Fractions with square roots
          /\[[^\]]*\]\s*\*\s*\[[^\]]*\]/g, // Matrix operations
          /\^T/g,                   // Transpose notation
        ];

        // Try to identify if this is primarily a mathematical expression
        let mathScore = 0;
        mathPatterns.forEach(pattern => {
          if (pattern.test(inputText)) mathScore++;
        });

        // If it has strong mathematical content, try to format as math
        if (mathScore >= 2 || inputText.includes('H ⊗') || 
            (inputText.includes('=') && inputText.includes('[') && inputText.includes(']'))) {
          const mathResult = formatMathExpression(inputText, false);
          if (mathResult !== inputText) {
            return mathResult;
          }
        }

        // Handle shorter mathematical expressions inline
        if (inputText.includes('|') && inputText.includes('⟩') ||
            inputText.includes('√') ||
            (inputText.includes('=') && inputText.includes('/')) ||
            inputText.includes('^T')) {
          
          const mathResult = formatMathExpression(inputText, true); // Use inline formatting
          if (mathResult !== inputText) {
            return mathResult;
          }
        }

        return inputText;
      };

      // Process the text for mathematical content
      const mathProcessed = processMixedContent(text);
      if (mathProcessed !== text) {
        return mathProcessed;
      }
      
      // Handle bold text
      if (text.includes('**')) {
        const parts = text.split('**');
        return parts.map((part, idx) => 
          idx % 2 === 1 ? <strong key={idx} style={{ color: 'var(--accent)' }}>{part}</strong> : part
        );
      }
      
      // Handle inline code (backticks)
      if (text.includes('`') && !text.startsWith('```')) {
        const parts = text.split('`');
        return parts.map((part, idx) => 
          idx % 2 === 1 ? 
            <code key={idx} style={{
              background: 'rgba(28, 225, 255, 0.1)',
              padding: '2px 4px',
              borderRadius: '3px',
              fontFamily: 'monospace',
              fontSize: '13px',
              color: 'var(--accent)'
            }}>{part}</code> : part
        );
      }
      
      return text;
    };

    // Split by lines and process each section
    const lines = reviewText.split('\n');
    const elements = [];
    let currentSection = [];
    let inCodeBlock = false;
    let codeBlockContent = '';
    let listItems = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Handle code blocks
      if (line.trim().startsWith('```')) {
        if (inCodeBlock) {
          // End of code block
          elements.push(
            <pre key={`code-${elements.length}`} style={{
              background: 'rgba(28, 225, 255, 0.1)',
              border: '1px solid rgba(28, 225, 255, 0.3)',
              borderRadius: '8px',
              padding: '16px',
              margin: '16px 0',
              color: 'var(--accent)',
              fontFamily: 'monospace',
              fontSize: '14px',
              overflowX: 'auto',
              whiteSpace: 'pre'
            }}>
              {codeBlockContent}
            </pre>
          );
          codeBlockContent = '';
          inCodeBlock = false;
        } else {
          // Start of code block
          inCodeBlock = true;
        }
        continue;
      }
      
      if (inCodeBlock) {
        codeBlockContent += line + '\n';
        continue;
      }
      
      // Handle headers
      if (line.startsWith('### ') || line.includes('🎯') || line.includes('📊') || line.includes('🧮')) {
        if (listItems.length > 0) {
          elements.push(
            <ul key={`list-${elements.length}`} style={{ 
              marginBottom: '20px', 
              paddingLeft: '24px',
              color: 'var(--light)',
              listStyle: 'none'
            }}>
              {listItems.map((item, idx) => (
                <li key={idx} style={{ 
                  marginBottom: '8px',
                  position: 'relative',
                  paddingLeft: '16px'
                }}>
                  <span style={{ 
                    position: 'absolute',
                    left: '0',
                    color: 'var(--accent)'
                  }}>•</span>
                  {item}
                </li>
              ))}
            </ul>
          );
          listItems = [];
        }
        
        elements.push(
          <h3 key={`h3-${elements.length}`} style={{ 
            color: 'var(--accent)', 
            fontSize: '1.4rem', 
            marginTop: '32px', 
            marginBottom: '16px',
            fontWeight: '600',
            borderBottom: '2px solid var(--surface-border)',
            paddingBottom: '8px'
          }}>
            {line.replace(/^#+\s*/, '')}
          </h3>
        );
      } else if (line.startsWith('## ') || line.startsWith('# ')) {
        if (listItems.length > 0) {
          elements.push(
            <ul key={`list-${elements.length}`} style={{ 
              marginBottom: '20px', 
              paddingLeft: '24px',
              color: 'var(--light)',
              listStyle: 'none'
            }}>
              {listItems.map((item, idx) => (
                <li key={idx} style={{ 
                  marginBottom: '8px',
                  position: 'relative',
                  paddingLeft: '16px'
                }}>
                  <span style={{ 
                    position: 'absolute',
                    left: '0',
                    color: 'var(--accent)'
                  }}>•</span>
                  {item}
                </li>
              ))}
            </ul>
          );
          listItems = [];
        }
        
        const isMainHeader = line.startsWith('# ');
        elements.push(
          <h2 key={`h2-${elements.length}`} style={{ 
            color: isMainHeader ? 'var(--secondary)' : 'var(--accent)', 
            fontSize: isMainHeader ? '1.8rem' : '1.5rem', 
            marginTop: isMainHeader ? '40px' : '28px', 
            marginBottom: '20px',
            fontWeight: '700',
            textAlign: isMainHeader ? 'center' : 'left',
            background: isMainHeader ? 'linear-gradient(90deg, var(--primary), var(--secondary))' : 'none',
            WebkitBackgroundClip: isMainHeader ? 'text' : 'none',
            WebkitTextFillColor: isMainHeader ? 'transparent' : 'inherit',
            backgroundClip: isMainHeader ? 'text' : 'none'
          }}>
            {line.replace(/^#+\s*/, '')}
          </h2>
        );
      } else if (line.startsWith('**') && line.includes('**')) {
        // Bold section headers
        const boldText = line.replace(/\*\*/g, '');
        elements.push(
          <h4 key={`h4-${elements.length}`} style={{ 
            color: 'var(--secondary)', 
            fontSize: '1.2rem', 
            marginTop: '24px', 
            marginBottom: '12px',
            fontWeight: '600'
          }}>
            {boldText}
          </h4>
        );
      } else if (line.trim().startsWith('- ') || line.trim().startsWith('→')) {
        // List items
        const itemText = line.replace(/^[\s\-→]*/, '');
        
        listItems.push(formatListItem(itemText));
      } else if (line.trim() && !line.startsWith('---')) {
        // Regular paragraphs
        if (listItems.length > 0) {
          elements.push(
            <ul key={`list-${elements.length}`} style={{ 
              marginBottom: '20px', 
              paddingLeft: '24px',
              color: 'var(--light)',
              listStyle: 'none'
            }}>
              {listItems.map((item, idx) => (
                <li key={idx} style={{ 
                  marginBottom: '8px',
                  position: 'relative',
                  paddingLeft: '16px'
                }}>
                  <span style={{ 
                    position: 'absolute',
                    left: '0',
                    color: 'var(--accent)'
                  }}>•</span>
                  {item}
                </li>
              ))}
            </ul>
          );
          listItems = [];
        }
        
        elements.push(
          <p key={`p-${elements.length}`} style={{ 
            marginBottom: '16px', 
            lineHeight: '1.7',
            color: 'var(--light)',
            fontSize: '15px'
          }}>
            {formatText(line.trim())}
          </p>
        );
      }
    }
    
    // Handle any remaining list items
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} style={{ 
          marginBottom: '20px', 
          paddingLeft: '24px',
          color: 'var(--light)',
          listStyle: 'none'
        }}>
          {listItems.map((item, idx) => (
            <li key={idx} style={{ 
              marginBottom: '8px',
              position: 'relative',
              paddingLeft: '16px'
            }}>
              <span style={{ 
                position: 'absolute',
                left: '0',
                color: 'var(--accent)'
              }}>•</span>
              {item}
            </li>
          ))}
        </ul>
      );
    }

    return elements;
  };

  return (
    <div style={{
      background: 'var(--surface)',
      borderRadius: '20px',
      padding: '32px',
      border: '1px solid var(--surface-border)',
      boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
      marginTop: '40px'
    }}>
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        marginBottom: '24px' 
      }}>
        <h2 style={{ 
          fontSize: '2rem', 
          color: 'var(--accent)',
          margin: 0,
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <span style={{ fontSize: '1.5rem' }}>🤖</span>
          AI Circuit Review
        </h2>
        
        <button
          onClick={generateAIReview}
          disabled={isAnalyzing || !analysisResults || serviceStatus !== 'ready'}
          style={{
            padding: '12px 24px',
            background: isAnalyzing || serviceStatus !== 'ready'
              ? 'var(--gray)' 
              : 'linear-gradient(135deg, var(--primary), var(--secondary))',
            border: 'none',
            borderRadius: '12px',
            color: 'white',
            cursor: isAnalyzing || !analysisResults || serviceStatus !== 'ready' ? 'not-allowed' : 'pointer',
            fontSize: '14px',
            fontWeight: '600',
            transition: 'all 0.3s ease',
            opacity: isAnalyzing || !analysisResults || serviceStatus !== 'ready' ? 0.6 : 1,
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          {isAnalyzing ? (
            <>
              <div style={{
                width: '16px',
                height: '16px',
                border: '2px solid transparent',
                borderTop: '2px solid white',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite'
              }} />
              Analyzing...
            </>
          ) : (
            <>
              <span>⚡</span>
              {serviceStatus === 'ready' ? 'Generate AI Review' : 'AI Service Unavailable'}
            </>
          )}
        </button>
      </div>

      {/* Service Status Indicator */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '8px', 
        marginBottom: '16px',
        padding: '8px 12px',
        borderRadius: '8px',
        fontSize: '14px',
        background: 'var(--dark)'
      }}>
        <div style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          backgroundColor: 
            serviceStatus === 'ready' ? '#00ff88' :
            serviceStatus === 'no-api-key' ? '#ffa500' :
            serviceStatus === 'error' ? '#ff4444' :
            '#999'
        }} />
        <span style={{ color: 'var(--gray)' }}>
          AI Service: {
            serviceStatus === 'ready' ? 'Ready' :
            serviceStatus === 'no-api-key' ? 'API Key Required' :
            serviceStatus === 'error' ? 'Configuration Error' :
            'Checking...'
          }
        </span>
        {(serviceStatus === 'no-api-key' || serviceStatus === 'error') && (
          <span style={{ 
            marginLeft: '8px', 
            fontSize: '12px', 
            color: 'var(--secondary)',
            cursor: 'pointer'
          }}
          onClick={() => {
            alert('Please add VITE_GEMINI_API_KEY to your .env.local file and restart the development server.');
          }}>
            ❓ Help
          </span>
        )}
        {serviceStatus !== 'ready' && serviceStatus !== 'unknown' && (
          <button
            onClick={checkServiceHealth}
            style={{
              background: 'none',
              border: '1px solid var(--surface-border)',
              color: 'var(--accent)',
              padding: '4px 8px',
              borderRadius: '4px',
              fontSize: '12px',
              cursor: 'pointer',
              marginLeft: '8px'
            }}
          >
            Retry
          </button>
        )}
      </div>

      {error && (
        <div style={{
          background: 'rgba(255, 68, 68, 0.1)',
          border: '1px solid rgba(255, 68, 68, 0.3)',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '24px',
          color: '#ff6b6b'
        }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {!analysisResults && (
        <div style={{
          background: 'rgba(28, 225, 255, 0.1)',
          border: '1px solid rgba(28, 225, 255, 0.3)',
          borderRadius: '12px',
          padding: '24px',
          textAlign: 'center',
          color: 'var(--accent)'
        }}>
          <p style={{ margin: 0, fontSize: '1.1rem' }}>
            <span style={{ fontSize: '2rem', display: 'block', marginBottom: '12px' }}>📊</span>
            Process a quantum circuit first to get AI-powered analysis and recommendations
          </p>
        </div>
      )}

      {review && (
        <div style={{
          background: 'var(--dark)',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid var(--surface-border)',
          maxHeight: '70vh',
          overflowY: 'auto'
        }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px', 
            marginBottom: '20px',
            paddingBottom: '12px',
            borderBottom: '1px solid var(--surface-border)'
          }}>
            <span style={{ fontSize: '1.2rem' }}>🧠</span>
            <span style={{ color: 'var(--accent)', fontWeight: '600' }}>AI Analysis Report</span>
          </div>
          
          <div style={{ fontSize: '15px', lineHeight: '1.7' }}>
            {formatReview(review)}
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default AIReview;
