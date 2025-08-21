from flask import Flask, request, jsonify
from flask_cors import CORS
import re

app = Flask(__name__)
CORS(app)

def estimate_time_complexity(code):
    code = code.lower()

    loop_keywords = ['for', 'while']
    loop_count = sum(len(re.findall(rf'\b{kw}\b', code)) for kw in loop_keywords)

    if 'recursion' in code or re.search(r'\bdef\b.*\brecurs', code):
        return "Likely O(2^n) – Recursive"
    elif loop_count == 0:
        return "O(1) – Constant Time"
    elif loop_count == 1:
        return "O(n) – Linear Time"
    elif loop_count == 2:
        return "O(n²) – Quadratic Time"
    else:
        return f"O(n^{loop_count}) – Polynomial Time"

@app.route('/api/analyze', methods=['POST'])
def analyze():
    data = request.get_json()
    code = data.get("code", "")
    if not code:
        return jsonify({"status": "error", "error": "No code provided"}), 400

    complexity = estimate_time_complexity(code)
    return jsonify({"status": "success", "timeComplexity": complexity})

if __name__ == '__main__':
    app.run(port=5000, debug=True)


