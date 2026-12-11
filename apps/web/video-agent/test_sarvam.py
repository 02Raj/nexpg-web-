import os
import sys
import requests

url = 'https://api.sarvam.ai/text-to-speech'
api_key = os.environ["SARVAM_API_KEY"].strip() if os.environ.get("SARVAM_API_KEY") else ""
if not api_key:
    print("SARVAM_API_KEY is required. Set it in your environment (or video-agent/.env) before running.", file=sys.stderr)
    raise SystemExit(1)
headers = {
    'api-subscription-key': api_key,
    'Content-Type': 'application/json'
}
payload = {
    'inputs': ['Hello world'],
    'target_language_code': 'en-IN',
    'speaker': 'anushka',
    'model': 'bulbul:v3',
    'pace': 1.05,
    'speech_sample_rate': 24000,
    'enable_preprocessing': True
}

r = requests.post(url, headers=headers, json=payload)
print("STATUS CODE:", r.status_code)
print("RESPONSE:", r.text)
