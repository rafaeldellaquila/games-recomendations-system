# Games Recommendation System

![Demo](./demo.png)

A web application that displays user profiles and game listings, with the ability to track user game plays for future machine learning recommendations using TensorFlow.js.

## Project Structure

- `index.html` - Main HTML file for the application
- `index.js` - Entry point for the application
- `view/` - Contains classes for managing the DOM and templates
- `controller/` - Contains controllers to connect views and services
- `service/` - Contains business logic for data handling
- `data/` - Contains JSON files with user and game data

## Setup and Run

1. Install dependencies:

```
npm install
```

2. Start the application:

```
npm start
```

3. Open your browser and navigate to `http://localhost:8080`

## Features

- User profile selection with details display
- Past played games history display
- Game listing with "Play Now" functionality
- Play tracking using sessionStorage

## Future Enhancements

- TensorFlow.js-based recommendation engine
- User similarity analysis
- Game recommendation based on play history
- Improved UI/UX design
- Persistent storage for play history and user data
- Write data inside a vector database like Pinecone or equivalent

## References

[Building a simple text classification neural network in TensorFlow.js](https://medium.com/@GeorgePerry/finding-intent-to-buy-from-instagram-comments-with-tensorflow-js-3f764c132be7)

[Build an AI to play Dino Run](https://blog.paperspace.com/dino-run/)
[Coding a deep learning model using TensorFlow.js](https://developer.ibm.com/tutorials/coding-a-deep-learning-model-using-tensorflow-javascript/)

[Reinforcement learning in the browser: An introduction to TensorFlow.js](https://medium.com/@pierrerouhard/reinforcement-learning-in-the-browser-an-introduction-to-tensorflow-js-9a02b143c099)
[TFJS MountainCar](https://github.com/prouhard/tfjs-mountaincar?source=post_page-----9a02b143c099---------------------------------------)
[Reinforcement Learning in JavaScript](https://scribbler.live/2024/06/28/Reinforcement-Learning-in-JavaScript.html)

[Neural Networks Explained](https://mlu-explain.github.io/neural-networks/)
[AWS MLU Explain](https://github.com/aws-samples/aws-mlu-explain)
[Awesome Machine Learning Visualizations](https://medium.com/analytics-vidhya/awesome-machine-learning-visualizations-5208f1617ec5)
[Introducing Vector Storage: A Lightweight Vector Database for the Browser](https://nitaiaharoni1.medium.com/introducing-vector-storage-a-lightweight-vector-database-for-the-browser-bc10775fd9dd)
