
# DQ-PalmNet
Automated Date Palm Disease Classification Mobile Application

## Project Overview

DQ-PalmNet is a mobile application for classifying date
palm diseases from images using a trained deep learning model.

The application uses:
- React Native and Expo for the mobile interface
- FastAPI for the backend
- DINOv2-small with a trained linear classification head
- Python and PyTorch for inference

## Supported Classes

1. Black Scorch
2. Dubas Infestation
3. White Scale
4. Healthy

The model only classifies these four categories.
It cannot reliably detect unrelated images or unknown diseases.

## Project Structure

DQ-PalmNet-App/       Mobile application
DQ-PalmNet-Backend/   FastAPI backend
Palm_Workflow/        Research code and trained model

## Requirements

- Python 3.10
- Node.js and npm
- Expo Go compatible with the project's Expo SDK
- iPhone and computer connected to the same local network

## Backend Setup

1. Open a terminal inside DQ-PalmNet-Backend.

2. Create a Python virtual environment:

   python -m venv .venv

3. Activate the environment in Windows PowerShell:

   .\.venv\Scripts\Activate.ps1

4. Install dependencies:

   python -m pip install -r requirements.txt

5. Start the backend:

   python -m uvicorn main:app --host 0.0.0.0 --port 8000

6. Open http://127.0.0.1:8000/docs to access
   the FastAPI documentation.

The trained checkpoint is located at:

Palm_Workflow/outputs/core4/models_dinov2/linear.pt

## Mobile Application Setup

1. Open another terminal inside DQ-PalmNet-App.

2. Install dependencies:

   npm ci

3. Configure the backend URL in the mobile application's
   API configuration to use the computer's local IP address.

   Example:
   http://192.168.1.10:8000/predict

   Replace this example with the computer's actual IP address.

4. Start Expo:

   npx expo start

5. Open the project using Expo Go on your iPhone.

## Application Workflow

1. Open the application.
2. Select Start.
3. Capture or upload a date palm image.
4. Wait for the model prediction.
5. View the predicted class and confidence.
6. Open the Disease Details screen for information
   about symptoms, possible causes, and treatment.
7. Select Scan Another Leaf to analyze another image.

## Testing

The application was tested using one representative
image from each supported class.

All four images were classified correctly.

Observed prediction times:
- Black Scorch: approximately 4 seconds
- Dubas Infestation: approximately 2 seconds
- White Scale: under 1 second
- Healthy: under 1 second

Average CPU processing time in a separate five-run
benchmark after warm-up: 0.082 seconds.

Camera, gallery, navigation, and backend connection
error handling also passed functional tests.

These checks do not establish general model accuracy.

## Limitations

- Classification is restricted to four trained classes.
- Unrelated photographs may receive incorrect classifications.
- Prediction confidence is not a confirmed diagnosis.
- The mobile application requires access to the running
  backend server.
- Disease information is advisory and does not replace
  assessment by an agricultural specialist.
