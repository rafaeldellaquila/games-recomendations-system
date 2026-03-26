import "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js";
import { workerEvents } from "../events/constants.js";

console.log("Model training worker initialized");

let _globalContext = {};
let _model = null;

const WEIGHTS = {
  category: 0.4,
  multiplayer: 0.3,
  price: 0.2,
  age: 0.1,
};

const TOTAL_EPOCHS = 100;

const normalize = (value, min, max) => (value - min) / (max - min || 1);

function computeProductAvgAgeNorm(products, users, minAge, maxAge) {
  const ageSums = {};
  const ageCounts = {};
  const midAge = (minAge + maxAge) / 2;

  users.forEach((user) => {
    user.played.forEach((p) => {
      ageSums[p.name] = (ageSums[p.name] || 0) + user.age;
      ageCounts[p.name] = (ageCounts[p.name] || 0) + 1;
    });
  });

  return Object.fromEntries(
    products.map((product) => {
      const avg = ageCounts[product.name]
        ? ageSums[product.name] / ageCounts[product.name]
        : midAge;
      return [product.name, normalize(avg, minAge, maxAge)];
    }),
  );
}

function makeContext(products, users) {
  const ages = users.map((u) => u.age);
  const prices = products.map((p) => p.price);

  const minAge = Math.min(...ages);
  const maxAge = Math.max(...ages);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);

  const categories = [...new Set(products.flatMap((p) => p.category))];
  const categoriesIndex = Object.fromEntries(
    categories.map((category, index) => [category, index]),
  );

  const productAvgAgeNorm = computeProductAvgAgeNorm(
    products,
    users,
    minAge,
    maxAge,
  );

  return {
    products,
    users,
    categoriesIndex,
    minAge,
    maxAge,
    minPrice,
    maxPrice,
    numCategories: categories.length,
    dimensions: 2 + categories.length + 1,
    productAvgAgeNorm,
  };
}

function encodeProduct(product, context) {
  return tf.tidy(() => {
    const price = tf.tensor1d([
      normalize(product.price, context.minPrice, context.maxPrice) *
        WEIGHTS.price,
    ]);

    const age = tf.tensor1d([
      (context.productAvgAgeNorm[product.name] ?? 0.5) * WEIGHTS.age,
    ]);

    const categoryArr = Array.isArray(product.category)
      ? product.category
      : [product.category];
    const vec = new Float32Array(context.numCategories);
    categoryArr.forEach((cat) => {
      const idx = context.categoriesIndex[cat];
      if (idx !== undefined) vec[idx] = 1;
    });
    const category = tf.tensor1d(vec).mul(WEIGHTS.category);

    const multiplayer = tf.tensor1d([
      (product.multiplayer ? 1 : 0) * WEIGHTS.multiplayer,
    ]);

    return tf.concat([price, age, category, multiplayer]);
  });
}

function encodeUser(user, context) {
  return tf.tidy(() => {
    if (user.played.length) {
      return tf
        .stack(user.played.map((product) => encodeProduct(product, context)))
        .mean(0)
        .reshape([1, context.dimensions]);
    }

    return tf
      .concat1d([
        tf.zeros([1]),
        tf.tensor1d([
          normalize(user.age, context.minAge, context.maxAge) * WEIGHTS.age,
        ]),
        tf.zeros([context.numCategories]),
        tf.zeros([1]),
      ])
      .reshape([1, context.dimensions]);
  });
}

function createTrainingData(context) {
  const inputs = [];
  const labels = [];

  context.users
    .filter((user) => user.played.length)
    .forEach((user) => {
      const userVector = encodeUser(user, context).dataSync();
      context.products.forEach((product) => {
        const productVector = encodeProduct(product, context).dataSync();
        const label = user.played.some((played) => played.name === product.name)
          ? 1
          : 0;

        inputs.push([...userVector, ...productVector]);
        labels.push(label);
      });
    });

  return {
    xs: tf.tensor2d(inputs),
    ys: tf.tensor2d(labels, [labels.length, 1]),
    inputDimension: context.dimensions * 2,
  };
}

async function configureNeuralNetAndTrain(
  trainData,
  totalEpochs = TOTAL_EPOCHS,
) {
  const model = tf.sequential();
  model.add(
    tf.layers.dense({
      inputShape: [trainData.inputDimension],
      units: 128,
      activation: "relu",
    }),
  );
  model.add(tf.layers.dense({ units: 64, activation: "relu" }));
  model.add(tf.layers.dense({ units: 32, activation: "relu" }));
  model.add(tf.layers.dense({ units: 16, activation: "relu" }));
  model.add(tf.layers.dense({ units: 1, activation: "sigmoid" }));

  model.compile({
    optimizer: tf.train.adam(0.001),
    loss: "binaryCrossentropy",
    metrics: ["accuracy"],
  });

  await model.fit(trainData.xs, trainData.ys, {
    epochs: totalEpochs,
    batchSize: 32,
    shuffle: true,
    callbacks: {
      onEpochEnd: (epoch, logs) => {
        postMessage({
          type: workerEvents.trainingLog,
          epoch,
          loss: logs.loss,
          accuracy: logs.acc,
        });
        postMessage({
          type: workerEvents.progressUpdate,
          progress: { progress: Math.round(((epoch + 1) / totalEpochs) * 100) },
        });
      },
    },
  });

  return model;
}

async function trainModel({ users }) {
  console.log("Training model with users:", users);

  const products = await (await fetch("/data/products.json")).json();
  const context = makeContext(products, users);

  context.productVectors = products.map((product) => ({
    name: product.name,
    meta: { ...product },
    vector: encodeProduct(product, context).dataSync(),
  }));

  _globalContext = context;

  const trainData = createTrainingData(context);
  _model = await configureNeuralNetAndTrain(trainData);

  postMessage({
    type: workerEvents.progressUpdate,
    progress: { progress: 100 },
  });
  postMessage({ type: workerEvents.trainingComplete });
}

function recommend(user, context) {
  if (_model === null) return;

  const userVector = encodeUser(user, context).dataSync();
  const inputs = context.productVectors.map(({ vector }) => [
    ...userVector,
    ...vector,
  ]);

  const scores = tf.tidy(() => {
    const inputTensor = tf.tensor2d(inputs);
    return Array.from(_model.predict(inputTensor).dataSync());
  });

  const recommendations = context.productVectors
    .map((product, index) => ({
      ...product.meta,
      name: product.name,
      score: scores[index],
    }))
    .sort((a, b) => b.score - a.score);

  postMessage({ type: workerEvents.recommend, user, recommendations });
}

const handlers = {
  [workerEvents.trainModel]: trainModel,
  [workerEvents.recommend]: (d) => recommend(d.user, _globalContext),
};

self.onmessage = (e) => {
  const { action, ...data } = e.data;
  if (handlers[action]) handlers[action](data);
};
