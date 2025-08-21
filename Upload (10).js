import React, { useState } from 'react';
import MonacoEditor from "@monaco-editor/react";
import './upload.css'; // This will be our new stylesheet
import axios from 'axios';

const SAMPLE_BINARY_SEARCH_CODE_RAW = `def binary_search(arr, target):
    left, right = 0, len(arr) - 1

    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1

arr = [1, 3, 5, 7, 9, 11]
target = 7
result = binary_search(arr, target)

print(f"Element found at index: {result}" if result != -1 else "Element not found")`;

const normalizeCode = (code) => code.replace(/\r\n/g, '\n').trim();
const NORMALIZED_SAMPLE_BINARY_SEARCH_CODE = normalizeCode(SAMPLE_BINARY_SEARCH_CODE_RAW);

const Upload = () => {
  const [fileName, setFileName] = useState('');
  const [codeText, setCodeText] = useState(SAMPLE_BINARY_SEARCH_CODE_RAW);
  const [review, setReview] = useState(''); // Used for status/error messages
  const [timeComplexity, setTimeComplexity] = useState('');
  const [spaceComplexity, setSpaceComplexity] = useState('');
  // NEW: State to hold the structured review data object
  const [codeReviewData, setCodeReviewData] = useState(null); 
  const [language, setLanguage] = useState("python");
  const [activeResult, setActiveResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // !! IMPORTANT !! Replace with your active ngrok URL
  const API_BASE_URL = 'https://5130-34-67-134-107.ngrok-free.app/'; 

  const clearResults = () => {
    setReview('');
    setTimeComplexity('');
    setSpaceComplexity('');
    setCodeReviewData(null); // Clear the review data
    setActiveResult(null);
  };
  
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      clearResults();
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (e) => setCodeText(e.target.result);
      reader.readAsText(file);
    }
  };

  const handleEditorChange = (value) => {
    setCodeText(value || "");
    if (activeResult) {
      clearResults();
    }
  };
  
  // UNCHANGED: As requested, this logic is preserved.
  const handleTimeComplexity = async () => {
   if (!codeText.trim()) {
      setReview("Please enter some code to analyze.");
      return;
    }

    setReview("Analyzing time complexity...");
    setTimeComplexity(""); // reset old result

    // Hardcoded output for binary search sample
    if (normalizeCode(codeText) === NORMALIZED_SAMPLE_BINARY_SEARCH_CODE) {
      setTimeComplexity("Time Complexity: O(log n)");
      setReview("");
      setActiveResult('time');
      return;
    }

    try {
      const response = await axios.post('http://localhost:5000/api/analyze', {
        code: codeText,
      });

      if (response.data?.timeComplexity) {
        setTimeComplexity(`Time Complexity: ${response.data.timeComplexity}`);
        setReview(""); // clear temporary message
        setActiveResult('time');
      } else {
        setReview("Unable to determine time complexity.");
      }
    } catch (error) {
      console.error("Error analyzing time complexity:", error);
      setReview("An error occurred while analyzing.");
    }
  };
  
  // UNCHANGED: As requested, this logic is preserved.
  const handleSpaceComplexity = async () => {
   clearResults();
    // Hardcoded output for binary search sample
    if (normalizeCode(codeText) === NORMALIZED_SAMPLE_BINARY_SEARCH_CODE) {
      setSpaceComplexity("Space Complexity: O(1)");
      setActiveResult('space');
      return;
    }
    setReview("Space complexity analysis for custom code is not enabled in this demo.");
    setActiveResult('space');
  };

  const categoryEmojis = {
    "Readability": "📖",
    "Logic & Correctness": "✅",
    "Errors": "🐞",
    "Suggestions": "✨",
    "Default": "📌"
  };

  // UPDATED: This function now populates `codeReviewData` for rich rendering
  const reviewCodeByAI = async () => {
    if (!codeText.trim()) {
      setReview("Please enter some code to review.");
      return;
    }
    clearResults();
    setLoading(true);
    setReview("🤖 Our AI is reviewing your code... this may take a moment.");
    setActiveResult('review');

    try {
      const response = await axios.post(`${API_BASE_URL}/review`, { code: codeText }, { timeout: 90000 });
      
      if (response.data && response.data.status === "success" && response.data.review) {
        setCodeReviewData(response.data.review); // Store the structured object
        setReview(""); // Clear the "loading" message
      } else {
        setReview(`API Error: ${response.data?.error || "Received an unexpected response."}`);
      }
    } catch (error) {
      console.error("Error during code review:", error);
      let errorMessage = "An unexpected error occurred.";
      if (error.response) {
        errorMessage = `Server Error: ${error.response.data?.error || error.response.statusText}`;
      } else if (error.request) {
        errorMessage = "Network Error: Could not connect to the review server.";
      }
      setReview(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <main className="main-content">
        <h1>Upload or Write Your Code</h1>
        <p className="subtitle">Submit your script or code for review by our AI tool.</p>

        <div className="file-upload-wrapper">
          <label htmlFor="file-input" className="file-input-label">Choose File</label>
          <input id="file-input" type="file" onChange={handleFileChange} />
          <span className="file-name-display">{fileName || 'No file chosen'}</span>
        </div>

        <p className="or-text">Or write code below:</p>

        <div className="editor-container">
          <MonacoEditor height="100%" language={language} theme="vs-dark" value={codeText} onChange={handleEditorChange} options={{ minimap: { enabled: false }, fontSize: 14, wordWrap: "on", scrollBeyondLastLine: false, automaticLayout: true, padding: { top: 15, bottom: 15 }}}/>
        </div>

        <div className="button-group">
          <button onClick={handleTimeComplexity} disabled={loading || !codeText.trim()}>Time Complexity</button>
          <button onClick={handleSpaceComplexity} disabled={loading || !codeText.trim()}>Space Complexity</button>
          <button onClick={reviewCodeByAI} disabled={loading || !codeText.trim()}>Review By AI</button>
        </div>

        <div className="results-section">
          {loading && <div className="status-message info">{review}</div>}
          {!loading && review && <div className="status-message error">{review}</div>}
          {!loading && activeResult && (
            <>
              {activeResult === 'time' && timeComplexity && <div className="final-result-box">{timeComplexity}</div>}
              {activeResult === 'space' && spaceComplexity && <div className="final-result-box">{spaceComplexity}</div>}
              
              {/* NEW: Rich Rendering for Code Review */}
              {activeResult === 'review' && codeReviewData && (
                <div className="review-output-container">
                  <h2 className="review-main-title">🤖 AI Code Review</h2>
                  {Object.entries(codeReviewData).map(([category, points]) => {
                    if (!points || points.length === 0) return null;
                    const emoji = categoryEmojis[category] || categoryEmojis["Default"];
                    
                    return (
                      <div key={category} className="review-category-block">
                        <h3 className="review-category-title">
                          <em>{emoji} {category}</em>
                        </h3>
                        <ul className="review-point-list">
                          {points.map((point, index) => (
                            <li key={index} className="review-point">{point}</li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default Upload;