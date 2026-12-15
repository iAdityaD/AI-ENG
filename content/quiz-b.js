/* Multiple-choice quizzes for the core ML, deep learning, frameworks, NLP, generative AI,
   agents, Rust and MLOps subjects. Each chapter gets 2 or 3 questions that test the
   "why" and "how" of the chapter, not trivia. Python code questions were run with python3,
   Rust code questions were compiled and run with rustc. */
(function () {
const R = String.raw;
const Q = (id, quiz) => ATLAS.extend(id, { quiz });

/* ---------------------------------------------------------------- machine-learning */

Q("machine-learning/ml-start", [
  { q: "In a test set, 70% of rows belong to class A. Your new model reaches 72% accuracy. What is the most useful conclusion?",
    choices: [
      "The model is strong, because 72% is far above the 50% of a coin flip",
      "The model is overfitting, because test accuracy should be below the class share",
      "The model barely beats always predicting class A (70%), so it has learned very little",
      "Accuracy cannot be compared with a baseline, so nothing can be concluded",
    ], answer: 2,
    explain: "The right reference point is the trivial baseline, here 'always predict the majority class', which already scores 70%. Chance level for a balanced coin is irrelevant when the classes are not balanced." },
  { q: "Which of these is a hyperparameter rather than a parameter?",
    choices: [
      "The coefficients of a fitted logistic regression",
      "The maximum depth you allow a decision tree to grow to",
      "The thresholds a decision tree learns at each split",
      "The bias term of a linear model",
    ], answer: 1,
    explain: "Parameters are learned from the data during training; hyperparameters are chosen by you before training. Split thresholds are learned, but the depth limit is set by you." },
  { q: "You tried 30 hyperparameter settings and kept the one with the best test-set accuracy, then reported that accuracy. What is wrong?",
    choices: [
      "The reported score is optimistic, because the test set was used to choose the model; selection belongs on a validation set",
      "Nothing, as long as the test set was never used for fitting weights",
      "30 settings is too few to find a good model",
      "Test accuracy is always lower than validation accuracy, so it is a pessimistic estimate",
    ], answer: 0,
    explain: "Choosing among 30 models by their test score lets noise in the test set pick the winner, so that score overstates performance on new data. Use a validation set (or cross-validation) to choose, then touch the test set once." },
]);

Q("machine-learning/workflow", [
  { q: "A churn dataset has many rows per customer. You split rows randomly into train and test and get excellent test scores. What is the most likely problem?",
    choices: [
      "The test set is too small",
      "Random splits always underestimate performance",
      "The model needs cross-validation instead of a single split",
      "Rows from the same customer are in both sets, so the model is partly recognising customers; split by customer (group split)",
    ], answer: 3,
    explain: "Related examples leaking across the split make test data look like training data, inflating the score. A group split keeps every customer entirely on one side, which matches how the model meets new customers." },
  { q: "You are forecasting next month's demand from three years of daily sales. How should you split the data?",
    choices: [
      "Shuffle all days and take a random 20% as validation",
      "Train on earlier dates and validate on later dates",
      "Use stratified k-fold so every fold has the same average demand",
      "Validate on the oldest year because it is the most stable",
    ], answer: 1,
    explain: "In production you always predict the future from the past, so the split must respect time. A random split lets the model peek at days surrounding each validation day, which it will never have when forecasting." },
  { q: "With 5-fold cross-validation on 1,000 examples, how many models are trained and how many examples does each one get validated on?",
    choices: ["1 model, 200 examples", "5 models, 800 examples each", "5 models, 200 examples each", "1,000 models, 1 example each"],
    answer: 2,
    explain: "Each of the 5 folds (200 examples) serves once as validation while the model trains on the other 800. The 1,000-model version is leave-one-out, a different and much more expensive scheme." },
]);

Q("machine-learning/linear", [
  { q: "What does this print?", lang: "py",
    code: R`import math
w, b = [2.0, -1.0], 0.5
x = [1.0, 3.0]
z = sum(wi * xi for wi, xi in zip(w, x)) + b
p = 1 / (1 + math.exp(-z))
print(round(z, 2), round(p, 2), int(p > 0.5))`,
    choices: ["0.5 0.62 1", "-0.5 0.38 0", "-0.5 0.62 1", "-0.5 0.38 1"],
    answer: 1,
    explain: "z = 2·1 + (−1)·3 + 0.5 = −0.5, and the sigmoid of a negative number is below 0.5 (0.38), so the predicted class is 0. A negative logit always means p below 0.5." },
  { q: "Why should you standardise features before fitting Ridge or Lasso?",
    choices: [
      "Because the solver cannot converge on unscaled data",
      "Because scaling removes correlation between features",
      "Because the penalty acts on weight size, and a feature in large units needs only a tiny weight, so it would be barely penalised compared with others",
      "Because regularisation only works on features with mean zero",
    ], answer: 2,
    explain: "The penalty λ‖w‖ compares weights across features, but a weight's size depends on the feature's units. Standardising puts all features on the same scale so the penalty treats them fairly; correlation is unchanged by scaling." },
  { q: "You have 200 features and suspect only about 10 matter. Which regularised model directly helps you find them?",
    choices: [
      "Lasso (L1), because it drives many weights exactly to zero",
      "Ridge (L2), because it shrinks every weight smoothly",
      "Plain least squares, because it is unbiased",
      "Logistic regression, because it outputs probabilities",
    ], answer: 0,
    explain: "The L1 penalty has corners at zero, so the optimum puts many weights exactly at zero: built-in feature selection. Ridge shrinks weights but almost never makes them exactly zero." },
]);

Q("machine-learning/ml-biasvar", [
  { q: "Learning curves show training accuracy 1.00 at every size, and validation accuracy rising from 0.52 to 0.79 as data grows. What is the diagnosis and the best next step?",
    choices: [
      "High bias; switch to a more flexible model",
      "High variance; more data or stronger regularisation will help",
      "The data is noisy; nothing will help",
      "Underfitting; train for more epochs",
    ], answer: 1,
    explain: "A large train/validation gap that narrows as data grows is the signature of high variance (memorising). High bias would show both curves low and close together, where more data would not help." },
  { q: "Polynomial fits give: degree 1 train 0.250 / val 0.301; degree 3 train 0.108 / val 0.109; degree 15 train 0.062 / val 0.147 (MSE). Which degree should you deploy?",
    choices: ["Degree 15, it has the lowest training error", "Degree 1, it is the simplest", "Degree 3, it has the lowest validation error", "Any of them, the differences are noise"],
    answer: 2,
    explain: "Model choice is made on validation error, which is lowest at degree 3. Degree 15's low training error with higher validation error is overfitting; degree 1 underfits." },
  { q: "Expected error on new data decomposes into bias² + variance + noise. Which statement is true?",
    choices: [
      "A flexible enough model can drive all three terms to zero",
      "Regularisation lowers bias and raises variance",
      "Adding training data mainly reduces bias",
      "The noise term is a floor that no model can go below",
    ], answer: 3,
    explain: "Irreducible noise comes from the data itself (unmeasured factors, label noise), so no model removes it. Regularisation does the opposite of the second option: it raises bias to cut variance." },
]);

Q("machine-learning/trees", [
  { q: "In gradient boosting, what does each new tree try to fit?",
    choices: [
      "A fresh bootstrap sample of the original labels",
      "The errors of the current ensemble (the negative gradient of the loss), scaled by a learning rate",
      "A random subset of features chosen independently of earlier trees",
      "The same targets as the first tree, with a deeper depth",
    ], answer: 1,
    explain: "Boosting is sequential: each shallow tree corrects what the ensemble so far gets wrong. Bootstrap samples and averaging independent trees describe random forests, which reduce variance rather than bias." },
  { q: "A user_id column with 50,000 unique values tops the impurity-based feature importance of your random forest. What should you conclude?",
    choices: [
      "Be suspicious: impurity importance is biased toward high-cardinality features; check with permutation importance",
      "user_id is the most predictive feature, so keep it",
      "Random forests cannot use high-cardinality features, so the result is a bug",
      "Increase the number of trees until the importance stabilises",
    ], answer: 0,
    explain: "A feature with many unique values offers many split points and can reduce impurity on training data by memorising, so impurity importance overrates it. Permutation importance on held-out data measures what actually helps prediction." },
  { q: "You lower a gradient boosting model's learning rate from 0.1 to 0.01. What else should you change?",
    choices: [
      "Reduce n_estimators, since each tree now matters more",
      "Increase max_depth to compensate",
      "Nothing; the learning rate only affects training speed",
      "Increase n_estimators (and use early stopping), since each tree now contributes less",
    ], answer: 3,
    explain: "A smaller learning rate shrinks each tree's contribution, so you need roughly ten times more trees to reach the same fit. It usually generalises better, which is why 'more trees, smaller rate, early stopping' is the standard recipe." },
]);

Q("machine-learning/ml-tree-scratch", [
  { q: "What does this print?", lang: "py",
    code: R`def gini(labels):
    n = len(labels)
    return 1 - sum((labels.count(c) / n) ** 2 for c in set(labels))

parent = [0, 0, 0, 0, 1, 1, 1, 1]
left, right = [0, 0, 0, 1], [0, 1, 1, 1]
weighted = (len(left) * gini(left) + len(right) * gini(right)) / len(parent)
print(gini(parent), gini(left), round(gini(parent) - weighted, 3))`,
    choices: ["0.5 0.375 0.125", "1.0 0.811 0.189", "0.5 0.25 0.25", "0.5 0.375 0.0"],
    answer: 0,
    explain: "A 50/50 node has Gini 1 − (0.5² + 0.5²) = 0.5; a 3-to-1 node has 1 − (0.75² + 0.25²) = 0.375. Both children are 0.375, so the gain is 0.5 − 0.375 = 0.125. The 1.0 and 0.811 values are the entropies, not Gini." },
  { q: "A node contains four classes in equal proportions. What are its entropy (in bits) and Gini impurity?",
    choices: ["Entropy 1, Gini 0.5", "Entropy 2, Gini 0.75", "Entropy 4, Gini 1", "Entropy 2, Gini 0.25"],
    answer: 1,
    explain: "Entropy = −4 × 0.25 × log₂ 0.25 = 2 bits, and Gini = 1 − 4 × 0.25² = 0.75. Entropy 1 and Gini 0.5 are the maxima for two classes only." },
  { q: "Why is the standard tree-building algorithm called greedy?",
    choices: [
      "It uses every feature at every node",
      "It grows trees until every leaf is pure",
      "At each node it picks the best split right now, without checking whether a worse split would allow better splits later",
      "It always prefers the feature with the most unique values",
    ], answer: 2,
    explain: "Finding the globally best tree is computationally intractable, so the algorithm makes the locally best choice and recurses. That is fast but can miss trees that need a weak first split, such as XOR-like patterns." },
]);

Q("machine-learning/svm-knn", [
  { q: "Your k-nearest-neighbours model uses age (years) and income (dollars) without scaling. What happens?",
    choices: [
      "Nothing: k-NN is scale-invariant",
      "Age dominates because it changes more often",
      "The model refuses to train",
      "Income dominates the distance, so neighbours are effectively chosen by income alone",
    ], answer: 3,
    explain: "Euclidean distance adds squared differences, and a 10,000-dollar gap swamps a 30-year gap. Standardise features so each contributes on a comparable scale." },
  { q: "After training a linear SVM, you delete a training point that lies far from the decision boundary and retrain. What happens to the boundary?",
    choices: [
      "It does not change, because only the support vectors (the closest points) define it",
      "It shifts slightly toward the deleted point",
      "It changes a lot, because every point has equal weight",
      "The margin gets wider",
    ], answer: 0,
    explain: "The maximum-margin solution depends only on the points on or inside the margin. Points far from the boundary have zero weight, unlike in logistic regression where every point pulls a little." },
  { q: "Where does the k-nearest-neighbours idea live on in modern AI systems?",
    choices: [
      "In the attention softmax",
      "In vector search for RAG: find the k stored embeddings closest to the query embedding",
      "In gradient boosting libraries",
      "In tokenisers",
    ], answer: 1,
    explain: "Retrieval in RAG is k-NN over embeddings, made fast with approximate indexes such as HNSW or IVF. The same weaknesses apply: the distance must reflect meaning, which is why the embedding model matters." },
]);

Q("machine-learning/unsupervised", [
  { q: "Your 2-D data forms two interlocking crescent shapes plus scattered outliers. Which clustering method fits best?",
    choices: [
      "k-means with k = 2",
      "PCA followed by k-means",
      "DBSCAN or HDBSCAN, which find dense regions of any shape and label outliers as noise",
      "A Gaussian mixture with two round components",
    ], answer: 2,
    explain: "k-means and Gaussian mixtures assume roughly round blobs and will cut each crescent in half; they also force outliers into clusters. Density-based methods follow arbitrary shapes and leave sparse points unassigned." },
  { q: "In a t-SNE plot, cluster A sits far from cluster B and close to cluster C. What can you safely conclude?",
    choices: [
      "A is more similar to C than to B in the original space",
      "Very little about between-cluster distances: t-SNE preserves local neighbourhoods, not global geometry",
      "The clusters are linearly separable",
      "The original data had three dimensions",
    ], answer: 1,
    explain: "t-SNE (and largely UMAP) optimise for keeping near neighbours near; gaps and distances between clusters are not reliable. Use them for visualisation, and PCA when you need a faithful linear projection." },
]);

Q("machine-learning/ml-kmeans-scratch", [
  { q: "What does this print?", lang: "py",
    code: R`points = [1, 2, 3, 10, 11, 12]
centres = [1.0, 2.0]
for _ in range(2):
    groups = [[], []]
    for p in points:
        nearest = min(range(2), key=lambda i: abs(p - centres[i]))
        groups[nearest].append(p)
    centres = [sum(g) / len(g) for g in groups]
print(centres)`,
    choices: ["[1.0, 7.6]", "[1.5, 11.0]", "[6.5, 6.5]", "[2.0, 11.0]"],
    answer: 3,
    explain: "Iteration 1: only 1 is nearest the first centre, so the centres become 1.0 and (2+3+10+11+12)/5 = 7.6. Iteration 2: 1, 2 and 3 are now nearer 1.0 than 7.6, giving 2.0 and 11.0. [1.0, 7.6] is what you see after just one step." },
  { q: "For k = 2 to 6 you get inertia 376.9, 75.6, 64.4, 54.9, 46.2 and silhouette 0.536, 0.737, 0.602, 0.482, 0.344. Which k do you choose?",
    choices: ["k = 6, lowest inertia", "k = 3, where the elbow is and the silhouette peaks", "k = 2, highest inertia drop", "k = 4, the middle value"],
    answer: 1,
    explain: "Inertia always falls as k grows, so its minimum is meaningless. The big drop stops after k = 3 (the elbow) and the silhouette, which rewards tight and well-separated clusters, is highest there too." },
  { q: "Why do libraries run k-means several times with different initial centres?",
    choices: [
      "Each step lowers inertia, so the algorithm converges, but only to a local optimum that depends on the start",
      "Because k-means is not guaranteed to converge at all",
      "To estimate the right value of k",
      "To average the centres from several runs",
    ], answer: 0,
    explain: "The assign and update steps can never increase inertia, so the loop stops, but different starts can end in different local optima. Keeping the run with the lowest inertia (plus k-means++ seeding) avoids bad ones; centres from runs are not averaged." },
]);

Q("machine-learning/metrics", [
  { q: "A fraud model has TP = 40, FP = 10, FN = 40, TN = 910. What are its precision and recall?",
    choices: ["Precision 0.50, recall 0.80", "Precision 0.95, recall 0.50", "Precision 0.80, recall 0.50", "Precision 0.80, recall 0.96"],
    answer: 2,
    explain: "Precision = TP/(TP+FP) = 40/50 = 0.80; recall = TP/(TP+FN) = 40/80 = 0.50. The 0.95 is accuracy (950/1000), which looks great only because fraud is rare." },
  { q: "For a cancer screening test, missing a cancer is far worse than an extra follow-up. How should you tune the classifier?",
    choices: [
      "Lower the decision threshold to raise recall, accepting more false positives",
      "Raise the threshold to maximise precision",
      "Maximise accuracy, which balances both errors",
      "Keep the threshold at 0.5 because the model is calibrated",
    ], answer: 0,
    explain: "When misses (false negatives) are costly, you want high recall, which you get by flagging more cases. The right threshold minimises expected cost, and 0.5 is only right when both errors cost the same." },
  { q: "Positives are 1% of your data. Which threshold-free metric better shows how useful the model is?",
    choices: ["ROC-AUC", "Accuracy", "R²", "PR-AUC (precision-recall area)"],
    answer: 3,
    explain: "With rare positives, ROC-AUC can look excellent because the huge number of true negatives keeps the false-positive rate tiny. PR-AUC focuses on how clean the flagged positives are, which is what matters." },
]);

Q("machine-learning/features", [
  { q: "You target-encode a high-cardinality category (replace each value by the mean label) using the whole training set, then run cross-validation. What goes wrong?",
    choices: [
      "Nothing; target encoding is just a transformation",
      "Each row's encoding includes its own label, so validation scores leak and look too good; fit the encoding inside each fold",
      "Target encoding only works on the test set",
      "It makes the model underfit",
    ], answer: 1,
    explain: "Any statistic computed from labels must be computed only from the training part of each fold, as it would be in production. Otherwise rare categories effectively memorise their own label." },
  { q: "For a daily sales model you add 'average sales over a 7-day window centred on the day'. Validation scores jump. Why should you distrust them?",
    choices: [
      "Rolling features always overfit",
      "The window is too short",
      "A centred window uses the next three days, which are not known at prediction time: leakage",
      "Averages hide seasonality",
    ], answer: 2,
    explain: "Time features must be built only from the past, for example a trailing 7-day window. Features that peek at the future work in validation and fail in production." },
  { q: "Your training data is 2% positive, so you oversample positives with SMOTE. What should you do with the test set?",
    choices: [
      "Leave it at its real class balance and evaluate with metrics that suit imbalance",
      "Oversample it the same way so it matches training",
      "Undersample the negatives so it is 50/50",
      "Drop it and rely on cross-validation",
    ], answer: 0,
    explain: "The test set must look like production, where positives stay rare. Rebalancing it changes precision and other metrics and no longer estimates real performance." },
]);

/* ---------------------------------------------------------------- deep-learning */

Q("deep-learning/mlp", [
  { q: "A five-layer network has no activation functions between its linear layers. What can it represent?",
    choices: [
      "Any continuous function, by the universal approximation theorem",
      "Only linear (affine) functions, exactly like a single linear layer",
      "Only functions with five or fewer bends",
      "Only classification boundaries, not regression",
    ], answer: 1,
    explain: "W₂(W₁x + b₁) + b₂ = (W₂W₁)x + (W₂b₁ + b₂), so stacked linear layers collapse into one. The universal approximation theorem needs a non-linear activation." },
  { q: "How many parameters does an MLP 784 → 256 → 10 have, including biases?",
    choices: ["200,960", "203,264", "203,520", "203,530"],
    answer: 3,
    explain: "First layer: 784·256 + 256 = 200,960. Second: 256·10 + 10 = 2,570. Total 203,530. Forgetting biases is the usual mistake." },
  { q: "An image can carry several tags at once (beach, sunset, dog). Which output layer and loss fit?",
    choices: [
      "Softmax over tags with cross-entropy",
      "A linear output with MSE",
      "One sigmoid per tag with binary cross-entropy",
      "Softmax with label smoothing",
    ], answer: 2,
    explain: "Softmax forces the tag probabilities to compete and sum to 1, which suits exactly one correct class. Multi-label needs an independent yes/no probability per tag." },
]);

Q("deep-learning/dl-mlp-scratch", [
  { q: "What does this print? (Softmax probabilities P for one example whose true class is 0.)", lang: "py",
    code: R`P = [0.7, 0.2, 0.1]
Y = [1, 0, 0]
dZ = [round(p - y, 2) for p, y in zip(P, Y)]
print(dZ)`,
    choices: ["[0.7, 0.2, 0.1]", "[-0.3, 0.2, 0.1]", "[0.3, -0.2, -0.1]", "[-0.7, 0.2, 0.1]"],
    answer: 1,
    explain: "The gradient of softmax cross-entropy with respect to the logits is P − Y. It is negative for the true class (push its logit up) and positive for the others (push them down), in proportion to how wrong each probability is." },
  { q: "X has shape (N, 2) and W₁ has shape (2, 16). What is the shape of dW₁ = Xᵀ · dA?",
    choices: ["(N, 16)", "(16, 2)", "(2, 16), the same as W₁", "(N, 2)"],
    answer: 2,
    explain: "Xᵀ is (2, N) and dA is (N, 16), so the product is (2, 16). A gradient always has the shape of the parameter it updates, a handy check when deriving backprop." },
  { q: "In the backward pass through a tanh layer we compute dA = dH ⊙ (1 − H²). Why 1 − H²?",
    choices: [
      "It is the derivative of tanh, written in terms of tanh's own output H",
      "It normalises the gradient to unit length",
      "It is a regularisation term",
      "It is the derivative of the softmax",
    ], answer: 0,
    explain: "d/da tanh(a) = 1 − tanh(a)², and H = tanh(A) was saved in the forward pass, so the derivative is cheap. When H is near ±1 this factor is near 0, which is why saturated tanh units learn slowly." },
]);

Q("deep-learning/init-norm", [
  { q: "With He (Kaiming) initialisation for a ReLU layer with fan_in = 512, what is the standard deviation of the weights?",
    choices: ["1/512 ≈ 0.002", "1/√512 ≈ 0.044", "√(2/512) = 0.0625", "2/512 ≈ 0.0039"],
    answer: 2,
    explain: "He initialisation uses variance 2/fan_in, so the standard deviation is √(2/512) = √(1/256) = 1/16. The 0.0039 is the variance, not the standard deviation." },
  { q: "What does this print? (RMSNorm with gain 1 and ε = 0.)", lang: "py",
    code: R`import math
x = [3.0, 4.0]
rms = math.sqrt(sum(v * v for v in x) / len(x))
print([round(v / rms, 3) for v in x])`,
    choices: ["[0.6, 0.8]", "[-1.0, 1.0]", "[0.429, 0.571]", "[0.849, 1.131]"],
    answer: 3,
    explain: "mean(x²) = (9 + 16)/2 = 12.5, so the RMS is 3.536 and the outputs are 3/3.536 and 4/3.536. [0.6, 0.8] is division by the L2 norm (5); [−1, 1] is LayerNorm, which also subtracts the mean." },
  { q: "Why do residual connections (y = x + F(x)) let 100-layer networks train?",
    choices: [
      "They halve the number of parameters",
      "The gradient flows unchanged through the identity path, so it does not shrink layer after layer",
      "They replace the need for activation functions",
      "They normalise activations to unit variance",
    ], answer: 1,
    explain: "The derivative of x + F(x) with respect to x is 1 + F′, so there is always a direct path for the gradient. Each layer only needs to learn a correction to the identity, which is easy to start at zero." },
]);

Q("deep-learning/dl-losses-acts", [
  { q: "What does this print? (Residuals of three predictions, one of them an outlier; Huber uses delta = 1.)", lang: "py",
    code: R`r = [1.0, 1.0, 10.0]
mse = sum(e * e for e in r) / 3
l1 = sum(abs(e) for e in r) / 3
huber = sum(0.5 * e * e if abs(e) <= 1 else abs(e) - 0.5 for e in r) / 3
print(round(mse, 2), round(l1, 2), round(huber, 2))`,
    choices: ["34.0 4.0 3.5", "4.0 34.0 3.5", "34.0 4.0 34.0", "11.33 4.0 3.5"],
    answer: 0,
    explain: "MSE squares the outlier (100), so it dominates: (1 + 1 + 100)/3 = 34. L1 and Huber grow only linearly for large errors, which is why they are called robust to outliers." },
  { q: "Why use BCEWithLogitsLoss on raw logits instead of applying a sigmoid and then BCELoss?",
    choices: [
      "It trains a different model",
      "It is required for multi-class problems",
      "It is only faster, the results are identical in floating point",
      "Combining them lets the library use a numerically stable formula, avoiding log(0) and overflow for large logits",
    ], answer: 3,
    explain: "sigmoid(30) rounds to 1.0 in float32, so log(1 − p) becomes log(0). The fused loss computes the same mathematical quantity with a log-sum-exp form that stays finite." },
  { q: "The sigmoid's derivative is at most 0.25. In the worst case, by what factor can a gradient shrink after passing back through 10 sigmoid layers (ignoring weights)?",
    choices: ["0.25 × 10 = 2.5", "0.25¹⁰ ≈ 1e-6", "1/10", "It cannot shrink, sigmoid is bounded"],
    answer: 1,
    explain: "The chain rule multiplies the local derivatives, so 0.25¹⁰ ≈ 9.5e-7. This is the vanishing gradient problem, and why ReLU-family activations (derivative 1 when active) replaced sigmoid in hidden layers." },
]);

Q("deep-learning/cnn", [
  { q: "A 32×32 input passes through a 5×5 convolution with stride 2 and no padding. What is the output size?",
    choices: ["14×14", "16×16", "28×28", "13×13"],
    answer: 0,
    explain: "⌊(N + 2P − K)/S⌋ + 1 = ⌊(32 − 5)/2⌋ + 1 = 13 + 1 = 14. Forgetting the + 1 gives 13; 28 is the stride-1 result." },
  { q: "How many parameters does a 3×3 convolution from 64 to 128 channels have, with bias?",
    choices: ["1,152", "8,320", "73,856", "It depends on the image size"],
    answer: 2,
    explain: "k·k·C_in·C_out + C_out = 9·64·128 + 128 = 73,856. The same filters slide over every position, so the count is independent of image size: that is weight sharing." },
  { q: "Why does a CNN need far fewer parameters than an MLP on the same image?",
    choices: [
      "It uses smaller numbers for its weights",
      "Each output looks only at a small neighbourhood (locality) and the same filter is reused at every position (weight sharing)",
      "It downsamples the image before the first layer",
      "It only processes grayscale images",
    ], answer: 1,
    explain: "A dense layer connects every pixel to every unit; a convolution connects a small patch and shares those weights across the image. These built-in assumptions (inductive biases) are also why CNNs need less data than Vision Transformers." },
]);

Q("deep-learning/rnn", [
  { q: "Why do plain RNNs struggle to learn dependencies across hundreds of steps?",
    choices: [
      "Backpropagation through time multiplies the gradient by the same recurrent weights at every step, so it vanishes or explodes",
      "They have too few parameters",
      "They cannot process variable-length input",
      "Their hidden state is reset every step",
    ], answer: 0,
    explain: "Repeated multiplication by W_h (and tanh derivatives below 1) shrinks or blows up the gradient exponentially with distance. The hidden state does carry information; the problem is learning to use it." },
  { q: "What makes the LSTM cell state a 'gradient highway'?",
    choices: [
      "It is normalised with LayerNorm",
      "It uses ReLU instead of tanh",
      "It updates additively, c_t = f ⊙ c_(t−1) + i ⊙ c̃, so gradients can pass through with the forget gate near 1",
      "It is computed in parallel across time",
    ], answer: 2,
    explain: "An additive update, gated rather than squashed through a matrix each step, lets gradients flow far back, the same idea as residual connections. LSTMs are still sequential across time." },
  { q: "State-space models such as Mamba are mixed into 2025-2026 LLMs mainly because they...",
    choices: [
      "produce better translations than attention",
      "remove the need for tokenisation",
      "need no training data",
      "keep constant memory per token at inference while still training in parallel, making long context cheaper",
    ], answer: 3,
    explain: "Full attention's KV cache grows with every token; a recurrent state does not. Hybrids keep some attention layers for precise recall and use these layers to cut long-context cost." },
]);

Q("deep-learning/attention", [
  { q: "What does this print? (Masked softmax over one row of attention scores.)", lang: "py",
    code: R`import math
scores = [2.0, 1.0, float("-inf")]
exps = [math.exp(s) for s in scores]
total = sum(exps)
print([round(e / total, 3) for e in exps])`,
    choices: ["[0.665, 0.245, 0.09]", "[0.731, 0.269, 0.0]", "An error: exp(-inf) is undefined", "[0.5, 0.5, 0.0]"],
    answer: 1,
    explain: "exp(−∞) = 0, so the masked position gets exactly zero weight and the rest renormalise. That is how the causal mask stops a token attending to future positions." },
  { q: "Why are attention scores divided by √d_k?",
    choices: [
      "To make the attention matrix symmetric",
      "To reduce memory use",
      "Because dot products of d_k-dimensional vectors grow with d_k, which would saturate the softmax and shrink gradients",
      "To convert scores to probabilities",
    ], answer: 2,
    explain: "With unit-variance components, q·k has variance d_k. Scaling by √d_k keeps scores around unit size so the softmax stays soft; the softmax itself does the conversion to probabilities." },
  { q: "You double the context length from 8k to 16k tokens. Roughly how does the cost of computing the full attention score matrix change?",
    choices: ["It stays the same", "It doubles", "It quadruples", "It grows by √2"],
    answer: 2,
    explain: "Every query is compared with every key: n² pairs, so 2× the length means 4× the work. FlashAttention avoids storing the matrix but still does the n² compute." },
]);

Q("deep-learning/dl-gpt-scratch", [
  { q: "A character-level GPT has a vocabulary of 65 characters. Before any training, what cross-entropy loss should it show?",
    choices: ["About 0.015", "About 6.02", "Exactly 0", "About 4.17 (ln 65)"],
    answer: 3,
    explain: "An untrained model guesses roughly uniformly, so the probability of the right character is 1/65 and the loss is −ln(1/65) ≈ 4.17. 6.02 is log₂ 65, but PyTorch's cross-entropy uses natural logs." },
  { q: "What does this print?", lang: "py",
    code: R`text = "hello"
x, y = text[:-1], text[1:]
print(list(zip(x, y)))`,
    choices: [
      "[('h', 'e'), ('e', 'l'), ('l', 'l'), ('l', 'o')]",
      "[('h', 'h'), ('e', 'e'), ('l', 'l'), ('l', 'l'), ('o', 'o')]",
      "[('h', 'e'), ('l', 'l')]",
      "[('hell', 'ello')]",
    ], answer: 0,
    explain: "Targets are the inputs shifted by one, so a sequence of length T gives T training pairs (here 4 from 5 characters). The model predicts each next character from everything before it." },
  { q: "Someone removes is_causal=True from the attention call. Training loss drops much faster, but generated text is garbage. Why?",
    choices: [
      "The learning rate is now too high",
      "Each position can now see the very token it must predict, so the model learns to copy instead of predict, a skill useless at generation time",
      "Without the mask the model has fewer parameters",
      "The softmax no longer sums to 1",
    ], answer: 1,
    explain: "During training all positions are processed at once, so only the mask hides the future. At generation the future does not exist yet, so a model that relied on peeking fails." },
]);

Q("deep-learning/embeddings", [
  { q: "What does this print?", lang: "py",
    code: R`import math
a, b = [1.0, 2.0, 2.0], [2.0, 0.0, 1.0]
dot = sum(x * y for x, y in zip(a, b))
norm = lambda v: math.sqrt(sum(x * x for x in v))
print(dot, round(dot / (norm(a) * norm(b)), 3))`,
    choices: ["4.0 0.596", "4.0 4.0", "5.0 0.745", "4.0 0.333"],
    answer: 0,
    explain: "The dot product is 2 + 0 + 2 = 4; ‖a‖ = 3 and ‖b‖ = √5 ≈ 2.236, so the cosine is 4/6.708 ≈ 0.596. Cosine similarity ignores vector length, which is why many embedding APIs return unit vectors." },
  { q: "You train a sentence embedding model contrastively with in-batch negatives and a batch of 64 (question, passage) pairs. How many negatives does each question get?",
    choices: ["1", "63", "64", "4,032"],
    answer: 1,
    explain: "Each question's own passage is the positive and the other 63 passages in the batch act as negatives for free. That is why larger batches usually give better contrastive embeddings." },
  { q: "Your embedding model supports Matryoshka truncation. What does that let you do?",
    choices: [
      "Embed longer documents than the model's max input length",
      "Use the first 256 of its 1,024 dimensions and still get useful (slightly worse) vectors, cutting storage and search cost",
      "Combine image and text in one vector",
      "Skip normalisation",
    ], answer: 1,
    explain: "Matryoshka training puts the most important information in the leading dimensions, so a prefix is itself a good embedding. Ordinary embeddings degrade badly if you just chop them." },
]);

Q("deep-learning/transfer", [
  { q: "You have 500 labelled images for a new classification task and a strong pretrained vision backbone. What is the best first approach?",
    choices: [
      "Train a CNN from scratch",
      "Fully fine-tune all layers with a high learning rate",
      "Freeze the backbone and train a new classification head on its features",
      "Collect a million images first",
    ], answer: 2,
    explain: "With little data, reusing the frozen general features and training only a small head is fast and resists overfitting. Full fine-tuning with a high learning rate risks wrecking the pretrained features." },
  { q: "Why use lower learning rates for early layers than for later layers when fine-tuning?",
    choices: [
      "Early layers learn general features (edges, syntax) worth keeping; later layers are more task-specific and need more change",
      "Early layers have more parameters",
      "Early layers receive larger gradients, so they need a lower rate to be stable",
      "It makes training deterministic",
    ], answer: 0,
    explain: "Discriminative learning rates protect the broadly useful low-level features while letting task-specific layers adapt, reducing catastrophic forgetting." },
  { q: "Your LLM app must answer questions about product prices that change every day. Which rung of the ladder fits?",
    choices: ["Continued pretraining on the price list", "Full fine-tuning every night", "LoRA fine-tuning on last month's prices", "RAG: retrieve the current prices at question time"],
    answer: 3,
    explain: "Fine-tuning bakes in a snapshot and changes behaviour, but it is a poor way to add facts that change. Retrieval gives the model today's data and lets you cite it." },
]);

Q("deep-learning/debugging", [
  { q: "A freshly initialised 10-class classifier reports an initial loss of 9.7. What should you suspect?",
    choices: [
      "Nothing, loss starts high",
      "The learning rate is too low",
      "The data has too few classes",
      "Something is off: it should be near ln(10) ≈ 2.3, so logits are too large (bad init or scaling) or the loss is wired wrong",
    ], answer: 3,
    explain: "An untrained model should be roughly uniform, giving loss ln(num_classes). A much larger starting loss means confident wrong predictions from the start, which wastes early training or hides a bug." },
  { q: "Your model cannot drive the loss near zero on a single batch of 4 examples, even after 1,000 steps. What does that tell you?",
    choices: [
      "There is a bug in the model, loss, labels or optimiser; any working model can memorise 4 examples",
      "You need more data",
      "You need more regularisation",
      "The batch size is too small to learn",
    ], answer: 0,
    explain: "Overfitting one tiny batch is a test of the plumbing, not of generalisation. If it fails, more data or regularisation will not fix it." },
  { q: "Predictions for the same input change every time you call your evaluation function. What did you most likely forget?",
    choices: ["torch.manual_seed in the training script", "model.eval(), so dropout is still active", "optimizer.zero_grad()", "To move the model to the GPU"],
    answer: 1,
    explain: "In training mode dropout randomly zeroes units on every forward pass and BatchNorm uses batch statistics. model.eval() switches both to inference behaviour; a seed would only hide the randomness." },
]);

/* ---------------------------------------------------------------- frameworks */

Q("frameworks/landscape", [
  { q: "Why does JAX insist that functions passed to jax.grad and jax.jit be pure (no side effects, no hidden state)?",
    choices: [
      "Pure functions run faster on CPUs",
      "Python cannot differentiate impure functions",
      "The transformations trace the function once and reuse the result, so side effects would run only at trace time or be lost",
      "It is a style preference with no technical reason",
    ], answer: 2,
    explain: "jit and grad work by tracing the function into a graph of array operations. A print or a mutation of a global is not part of that graph, so it behaves surprisingly; pure functions make the transformation correct." },
  { q: "What is special about Keras 3?",
    choices: [
      "It only runs on TPUs",
      "The same Keras model code can run on a TensorFlow, JAX or PyTorch backend",
      "It replaced PyTorch's nn.Module",
      "It removed the Functional API",
    ], answer: 1,
    explain: "Keras 3 is multi-backend, which makes it a good place to learn concepts and pick the backend later. It is a separate high-level API, not part of PyTorch." },
]);

Q("frameworks/tensors", [
  { q: "Your training loop calls loss.item() every step to log the loss, and GPU utilisation is lower than expected. Why can this hurt?",
    choices: [
      "item() copies the whole model to the CPU",
      "item() forces the CPU to wait until the GPU has finished all queued work (a sync), breaking the asynchronous pipeline",
      "item() disables autograd for the rest of the step",
      "item() converts the loss to float16",
    ], answer: 1,
    explain: "CUDA work is queued asynchronously, and reading a value back to Python must wait for it. Logging every N steps, or accumulating on the GPU, avoids the stall." },
  { q: "You compute x_gpu + y_cpu where one tensor is on CUDA and the other on the CPU. What happens in PyTorch?",
    choices: [
      "PyTorch moves the CPU tensor to the GPU automatically",
      "The result is placed on the CPU",
      "It raises an error; you must move tensors to the same device explicitly",
      "It silently returns zeros",
    ], answer: 2,
    explain: "Operations between tensors on different devices fail, which forces you to be explicit about costly transfers. (Plain Python numbers and 0-dimensional CPU tensors are the exception.)" },
  { q: "How does JAX compute gradients compared with PyTorch?",
    choices: [
      "jax.grad(f) returns a new function that computes the gradient of a pure function; there is no tape recording operations on tensors",
      "JAX records a tape exactly like tf.GradientTape",
      "JAX uses finite differences",
      "JAX stores .grad on every array",
    ], answer: 0,
    explain: "PyTorch records operations on tensors with requires_grad and fills .grad on backward(); TensorFlow records inside a GradientTape. JAX transforms functions instead, a functional style that composes with jit and vmap." },
]);

Q("frameworks/fw-autograd-lab", [
  { q: "w is a tensor with value 3.0 and requires_grad=True. Twice, you compute loss = w * w and call loss.backward(), without zeroing gradients in between. What is w.grad?",
    choices: ["6.0", "9.0", "12.0", "An error: backward cannot be called twice"],
    answer: 2,
    explain: "Each backward adds d(w²)/dw = 2w = 6 into w.grad, so two calls give 12. Building a fresh graph each time is fine; calling backward twice on the same graph is what needs retain_graph. This accumulation is why loops call zero_grad()." },
  { q: "You want an effective batch of 64 but only 16 fit in memory, so you accumulate gradients over 4 micro-batches before one optimiser step. Each micro-batch loss is a mean. What must you do to match the full-batch gradient?",
    choices: [
      "Nothing, accumulation handles it",
      "Multiply each loss by 4",
      "Divide the learning rate by 16",
      "Divide each micro-batch loss by 4 before backward",
    ], answer: 3,
    explain: "Summing four mean gradients gives four times the mean of the full batch. Scaling each loss by 1/4 (1/k in general) makes the accumulated gradient equal the 64-example mean." },
  { q: "What does tensor.detach() do?",
    choices: [
      "Copies the data to the CPU",
      "Returns a tensor that shares the same data but is cut from the graph, so no gradient flows back through it",
      "Deletes the tensor's gradient",
      "Freezes the parameters of the whole model",
    ], answer: 1,
    explain: "detach is used to log a value or to make a target that must not receive gradients. It does not copy memory or move devices; torch.no_grad() is the tool for turning off graph recording for a whole block." },
]);

Q("frameworks/models", [
  { q: "In __init__ you store layers in a plain Python list: self.layers = [nn.Linear(8, 8) for _ in range(3)]. Training runs but the loss never improves. Why?",
    choices: [
      "nn.Linear needs bias=False inside lists",
      "Lists are too slow for the forward pass",
      "The layers are not registered as submodules, so model.parameters() misses them and the optimiser never updates them; use nn.ModuleList",
      "You must call super().__init__() twice",
    ], answer: 2,
    explain: "nn.Module only auto-registers attributes that are Modules, Parameters or Module containers. A plain list hides them from parameters(), .to(device) and the state_dict." },
  { q: "How many parameters does nn.Linear(512, 2048) have?",
    choices: ["1,048,576", "1,050,624", "1,049,088", "2,560"],
    answer: 1,
    explain: "Weights 512 × 2048 = 1,048,576 plus one bias per output, 2,048, gives 1,050,624. Checking counts like this against expectations catches wiring bugs." },
]);

Q("frameworks/data", [
  { q: "GPU utilisation hovers at 35% and profiling shows the GPU waiting between steps. What is the first thing to try?",
    choices: [
      "A bigger model",
      "Lower the learning rate",
      "Switch to float64",
      "Load data in parallel: increase DataLoader num_workers, enable pin_memory and prefetching",
    ], answer: 3,
    explain: "If the GPU is idle between steps, the input pipeline is the bottleneck. Background workers decode and batch while the GPU computes; pinned memory speeds the host-to-GPU copy." },
  { q: "Your dataset has text sequences of different lengths, and the default DataLoader fails to stack them into a batch. What is the standard fix?",
    choices: [
      "A custom collate_fn that pads each batch to its longest sequence (and returns a mask)",
      "Set batch_size=1 forever",
      "Truncate every sequence to 1 token",
      "Use shuffle=False",
    ], answer: 0,
    explain: "collate_fn decides how a list of samples becomes a batch. Padding per batch, rather than to a global maximum, wastes the least compute." },
  { q: "In a tf.data pipeline, why must shuffle come before batch?",
    choices: [
      "batch fails on shuffled data",
      "Otherwise you only shuffle the order of whole batches, and the same examples always stay together",
      "shuffle after batch uses more memory",
      "The order does not matter",
    ], answer: 1,
    explain: "Shuffling batches keeps each batch's contents fixed, which reduces the randomness that helps SGD. Shuffle examples, then batch, then prefetch." },
]);

Q("frameworks/training", [
  { q: "Which order of steps inside a PyTorch training iteration is correct?",
    choices: [
      "forward, loss, optimizer.step(), backward, zero_grad",
      "zero_grad, forward, loss, backward, clip gradients, optimizer.step(), scheduler.step()",
      "zero_grad, forward, loss, optimizer.step(), backward",
      "forward, backward, loss, zero_grad, step",
    ], answer: 1,
    explain: "Gradients must exist (backward) and be clipped before the optimiser uses them. Clipping after step() or stepping before backward silently does the wrong thing." },
  { q: "Which Keras callback lowers the learning rate when the validation loss stops improving?",
    choices: ["EarlyStopping", "ModelCheckpoint", "TensorBoard", "ReduceLROnPlateau"],
    answer: 3,
    explain: "ReduceLROnPlateau watches a metric and cuts the rate after a set patience. EarlyStopping stops training instead, and ModelCheckpoint saves weights." },
]);

Q("frameworks/fw-training-lab", [
  { q: "Validation accuracy peaked at epoch 28 and early stopping uses patience 10. When does training stop, and which weights should you use?",
    choices: [
      "At epoch 38; reload the checkpoint saved at epoch 28",
      "At epoch 28; use the current weights",
      "At epoch 38; use the epoch-38 weights",
      "At epoch 10; use the epoch-10 weights",
    ], answer: 0,
    explain: "Patience means 'stop after 10 epochs without improvement', so 28 + 10 = 38. The final weights are 10 epochs past the best point, which is why the script checkpoints the best model and reloads it." },
  { q: "You switch the training script to bf16 autocast on a GPU. Do you need a GradScaler?",
    choices: [
      "Yes, always with mixed precision",
      "Yes, but only for the validation loop",
      "No; bf16 has the same exponent range as fp32, so small gradients do not underflow (fp16 is the one that needs loss scaling)",
      "No, because autocast disables gradients",
    ], answer: 2,
    explain: "fp16 has only 5 exponent bits, so tiny gradients flush to zero unless the loss is scaled up. bf16 keeps 8 exponent bits like fp32, trading mantissa precision instead." },
]);

Q("frameworks/performance", [
  { q: "A model runs out of GPU memory because of stored activations, and a smaller batch hurts convergence. Which technique trades extra compute for less activation memory?",
    choices: ["Gradient checkpointing (recompute activations during backward)", "torch.compile", "A larger learning rate", "pin_memory=True"],
    answer: 0,
    explain: "Checkpointing keeps only some activations and recomputes the rest in the backward pass, costing roughly one extra forward pass. torch.compile speeds things up but does not mainly target activation memory." },
  { q: "Where does most of torch.compile's speed-up come from?",
    choices: [
      "Converting the model to float64",
      "Fusing element-wise operations into fewer kernels and removing Python overhead, so data makes fewer round trips to GPU memory",
      "Pruning unused weights",
      "Running on more GPUs automatically",
    ], answer: 1,
    explain: "Many layers are memory-bound: each separate op reads and writes the whole tensor. A fused kernel reads once and writes once. The precision and number of GPUs are unchanged." },
]);

Q("frameworks/fw-precision-lab", [
  { q: "Inside CUDA autocast with bf16, which operation typically stays in fp32?",
    choices: ["Matrix multiplications in linear layers", "Convolutions", "The loss and precision-sensitive reductions (and softmax on CUDA)", "The query, key and value projection matmuls"],
    answer: 2,
    explain: "Autocast runs matmuls and convolutions in low precision for speed, but keeps operations that accumulate many values or take logs in fp32 to avoid rounding errors. The master weights also stay fp32." },
  { q: "You time a model's first call after torch.compile and it is slower than eager mode. What is wrong with the benchmark?",
    choices: [
      "torch.compile always makes models slower",
      "Nothing; compiled models are slower on the first call and every call",
      "You must use float16 to see a speed-up",
      "The first call includes compilation; warm up first, then time many later calls",
    ], answer: 3,
    explain: "Compilation happens lazily on the first call (and on new input shapes). Benchmarks should exclude warm-up and average many runs; GPU timing also needs a synchronize." },
]);

Q("frameworks/export", [
  { q: "Why call model.eval() before exporting or tracing a model for serving?",
    choices: [
      "So dropout is switched off and BatchNorm uses its stored running statistics, making the exported graph behave like inference",
      "It is needed to save the weights in safetensors",
      "It declares the dynamic axes",
      "It quantises the model",
    ], answer: 0,
    explain: "In training mode dropout is random and BatchNorm uses batch statistics, so a graph captured that way gives wrong or noisy outputs. After export, compare outputs with the original on real inputs." },
  { q: "You want to run a quantised open LLM locally with llama.cpp or Ollama. Which format do you need?",
    choices: ["TorchScript", "SavedModel", "GGUF", "Core ML"],
    answer: 2,
    explain: "GGUF is the quantised single-file format used by llama.cpp and tools built on it. SavedModel targets TF Serving and Core ML targets Apple devices." },
]);

Q("frameworks/fw-export-lab", [
  { q: "Why is saving model.state_dict() preferred over pickling the whole model object?",
    choices: [
      "state_dict files are always smaller",
      "It keeps checkpoints independent of the class's code layout, and loading a pickle can execute arbitrary code",
      "Pickles cannot store tensors",
      "state_dict includes the training data",
    ], answer: 1,
    explain: "A pickled object breaks when the class moves or changes, and unpickling untrusted files is a security risk (hence weights_only=True by default). safetensors goes further and stores only raw tensors." },
  { q: "load_state_dict(..., strict=False) returns missing_keys=['2.bias'] and you ignore it. What happens?",
    choices: [
      "PyTorch fills the bias with zeros from the file",
      "The load fails",
      "The layer is removed from the model",
      "That bias keeps its random initial value, so the model silently differs from the one you saved",
    ], answer: 3,
    explain: "strict=False turns key mismatches into a report instead of an error. It is useful for partial loading, but you must read the report, or you run a partly random model." },
]);

Q("frameworks/distributed", [
  { q: "Full fine-tuning a 7B model with Adam in mixed precision needs about 16 bytes per parameter (weights, gradients, fp32 master copy, two Adam moments), about 112 GB, before activations. You have 8 GPUs with 80 GB each. Which approach makes it fit?",
    choices: [
      "DDP, because 8 GPUs give 640 GB",
      "Gradient accumulation",
      "FSDP or ZeRO, which shard parameters, gradients and optimiser state across the GPUs",
      "A larger batch size",
    ], answer: 2,
    explain: "DDP keeps a full copy of everything on each GPU, so each one still needs 112 GB. Sharding splits that state 8 ways (about 14 GB each). Accumulation and batch size do not shrink the model's state." },
  { q: "In plain data-parallel training (DDP), what do the GPUs exchange every step?",
    choices: ["Their training batches", "Gradients, which are all-reduced (averaged) so every replica applies the same update", "Optimiser states", "Nothing until the end of training"],
    answer: 1,
    explain: "Each GPU computes gradients on its own data; averaging them keeps all copies identical. Data never moves between GPUs." },
  { q: "Which Hugging Face library would you reach for to run DPO or GRPO post-training?",
    choices: ["datasets", "tokenizers", "safetensors", "trl"],
    answer: 3,
    explain: "trl (Transformer Reinforcement Learning) implements SFT, DPO, GRPO and related trainers on top of transformers, with peft for LoRA." },
]);

/* ---------------------------------------------------------------- nlp */

Q("nlp/text-basics", [
  { q: "What does this print? (Inverse document frequency, idf = ln(N / df).)", lang: "py",
    code: R`import math
docs = ["the cat sat", "the dog ran", "the kernel crashed", "the cat ran"]
N = len(docs)
for word in ["the", "cat", "kernel"]:
    df = sum(word in d.split() for d in docs)
    print(word, round(math.log(N / df), 2))`,
    choices: [
      "the 1.39 / cat 0.69 / kernel 0.0",
      "the 0.0 / cat 0.69 / kernel 1.39",
      "the 4 / cat 2 / kernel 1",
      "the 0.0 / cat 0.0 / kernel 0.0",
    ], answer: 1,
    explain: "'the' appears in all 4 documents, so ln(4/4) = 0 and it carries no weight; 'kernel' appears in one, ln(4) = 1.39. TF-IDF rewards words that are frequent in a document but rare overall." },
  { q: "Why is BM25 still the 'sparse' half of hybrid retrieval in RAG systems?",
    choices: [
      "It understands paraphrases better than embeddings",
      "It needs a GPU",
      "It matches exact rare terms such as product names, error codes and IDs that dense embeddings often blur",
      "It produces probabilities",
    ], answer: 2,
    explain: "Embeddings capture meaning but can miss exact tokens like 'ERR_4031'. Keyword scoring catches them, so the two fail in different places and combine well." },
]);

Q("nlp/nlp-embeddings-scratch", [
  { q: "In the co-occurrence approach, why do 'cat' and 'kitten' end up with similar vectors?",
    choices: [
      "They share letters",
      "Someone labelled them as synonyms",
      "They are next to each other in the vocabulary",
      "They appear near the same context words (drinks, chases, milk), so their rows of the co-occurrence matrix are similar",
    ], answer: 3,
    explain: "This is the distributional hypothesis: meaning is inferred from the company a word keeps. No labels or spelling are involved." },
  { q: "Why reweight raw co-occurrence counts with PPMI before SVD?",
    choices: [
      "Very common words like 'the' co-occur with everything; PPMI down-weights pairs that occur only as often as chance predicts",
      "To make the matrix square",
      "SVD cannot handle integers",
      "To remove rare words",
    ], answer: 0,
    explain: "Raw counts are dominated by frequent function words. PMI asks whether two words appear together more than their individual frequencies would predict, which is the informative signal." },
  { q: "A static embedding gives 'bank' one vector. What problem does a contextual model solve?",
    choices: [
      "It makes vectors shorter",
      "It gives 'bank' different vectors in 'river bank' and 'bank loan', because each vector depends on the sentence",
      "It removes the need for a vocabulary",
      "It trains without data",
    ], answer: 1,
    explain: "Static vectors average all senses of a word into one point. Transformer embeddings compute each token's vector from its context." },
]);

Q("nlp/tokenization", [
  { q: "Why do LLMs often miscount the letter r in 'strawberry'?",
    choices: [
      "They are trained only on lowercase text",
      "The model sees subword tokens such as 'straw' and 'berry', not individual letters",
      "Counting needs a calculator tool",
      "The word is rare in training data",
    ], answer: 1,
    explain: "Letter-level facts must be inferred from token ids that hide the spelling. The same effect makes reversing strings and some arithmetic hard." },
  { q: "English averages about 0.75 words per token. Roughly how many tokens is a 1,500-word English document?",
    choices: ["About 1,125", "About 1,500", "About 3,000", "About 2,000"],
    answer: 3,
    explain: "1,500 words ÷ 0.75 words per token = 2,000 tokens. Multiplying instead of dividing gives 1,125. Code and many other languages need more tokens per word." },
  { q: "After fine-tuning a chat model you serve it with a slightly different chat template (other special tokens around the roles). What typically happens?",
    choices: [
      "Quality degrades silently, because the model sees token patterns it was not trained on",
      "The server refuses to load the model",
      "Nothing; special tokens are ignored",
      "Responses become faster",
    ], answer: 0,
    explain: "Special tokens mark roles and turn boundaries, and the model learned exactly those patterns. A mismatch still produces text, just worse text, which makes it hard to notice." },
]);

Q("nlp/nlp-bpe", [
  { q: "What does this print? (One BPE training step: count adjacent symbol pairs weighted by word frequency.)", lang: "py",
    code: R`from collections import Counter
corpus = {"hug": 10, "pug": 5, "pun": 12, "bun": 4, "hugs": 5}
pairs = Counter()
for word, freq in corpus.items():
    for a, b in zip(word, word[1:]):
        pairs[a + b] += freq
print(pairs.most_common(2))`,
    choices: [
      "[('un', 16), ('pu', 17)]",
      "[('hu', 15), ('ug', 15)]",
      "[('ug', 20), ('pu', 17)]",
      "[('pu', 17), ('un', 16)]",
    ], answer: 2,
    explain: "'ug' occurs in hug (10), pug (5) and hugs (5) = 20; 'pu' in pug and pun = 17. BPE merges the most frequent pair first, so 'ug' becomes a new token. Counts are weighted by how often each word appears." },
  { q: "Why can a byte-level BPE tokenizer encode any input string, including emoji and rare scripts?",
    choices: [
      "Its vocabulary contains every Unicode character",
      "It falls back to the 256 single-byte tokens, so nothing is ever 'unknown'",
      "It drops characters it does not know",
      "It switches to a character tokenizer",
    ], answer: 1,
    explain: "Every string is a sequence of bytes, and all 256 byte values are in the base vocabulary. Rare text just costs more tokens." },
  { q: "What is the main trade-off when choosing a larger BPE vocabulary?",
    choices: [
      "Shorter token sequences (cheaper attention, more text per context) versus a bigger embedding and output layer",
      "Faster training versus worse multilingual support",
      "Fewer merges versus more unknown tokens",
      "There is no trade-off; bigger is always better",
    ], answer: 0,
    explain: "More merges pack more text into each token, which is especially fair to non-English text. But every token needs a row in the embedding and output matrices, which costs parameters and softmax compute." },
]);

Q("nlp/architectures", [
  { q: "You need to classify 50 million support tickets a day and build embeddings for search, as cheaply as possible. Which family fits best?",
    choices: [
      "A large decoder-only chat model",
      "An encoder-decoder translation model",
      "An image diffusion model",
      "An encoder-only model (BERT-style), which reads the whole input bidirectionally",
    ], answer: 3,
    explain: "Encoders are small, fast and see the full input at once, ideal for classification, embeddings and rerankers at scale. A decoder can do it too, at far higher cost per item." },
  { q: "Why did decoder-only models win for general-purpose assistants?",
    choices: [
      "They are the only family that uses attention",
      "Next-token prediction uses every token as a training signal, scales simply, and turns every task into text continuation",
      "They need no tokenizer",
      "They are bidirectional",
    ], answer: 1,
    explain: "One objective on raw text gives a training signal at every position, and with instruction tuning one model handles all tasks. Decoders are causal, not bidirectional." },
  { q: "In an encoder-decoder model such as T5 or Whisper, what does cross-attention do?",
    choices: [
      "Lets each encoder token attend to every other encoder token",
      "Lets the decoder attend to future decoder tokens",
      "Lets each decoder position attend to the encoder's output representations of the input",
      "Combines two different models' outputs",
    ], answer: 2,
    explain: "Queries come from the decoder and keys and values from the encoder output, so generation is conditioned on the input (source text or audio). Encoder self-attention is the first option." },
]);

Q("nlp/pretraining", [
  { q: "Using C ≈ 6·N·D, roughly how much compute does training a 7B-parameter model on 2 trillion tokens take?",
    choices: ["8.4 × 10²² FLOPs", "1.4 × 10²² FLOPs", "8.4 × 10¹⁸ FLOPs", "8.4 × 10²⁵ FLOPs"],
    answer: 0,
    explain: "6 × 7×10⁹ × 2×10¹² = 84 × 10²¹ = 8.4 × 10²². The factor 6 counts the forward (2) and backward (4) FLOPs per parameter per token; dropping it gives 1.4 × 10²²." },
  { q: "Chinchilla suggests about 20 tokens per parameter is compute-optimal. Why do labs train small models on hundreds or thousands of tokens per parameter anyway?",
    choices: [
      "Scaling laws stop applying to small models",
      "More tokens make the model use less memory",
      "Compute-optimal for training is not cost-optimal overall: a smaller model trained longer is cheaper to serve for billions of requests",
      "They have run out of parameters",
    ], answer: 2,
    explain: "Chinchilla minimises training compute for a given loss. When inference dominates lifetime cost, spending extra training compute on a smaller model pays off." },
  { q: "A model card says '1T total parameters, 32B active' (Mixture of Experts). What does that mean for serving?",
    choices: [
      "It needs the memory of a 32B model and the compute of a 1T model",
      "Per-token compute is like a 32B dense model, but all 1T parameters must be held in memory",
      "It is just a 32B model with extra marketing",
      "It can only run on one GPU",
    ], answer: 1,
    explain: "The router sends each token to a few experts, so only about 32B parameters do work per token. Any token may need any expert, so the whole set must be loaded." },
]);

Q("nlp/posttraining", [
  { q: "What is the key simplification DPO makes compared with classic RLHF with PPO?",
    choices: [
      "It uses no preference data",
      "It needs no reference model",
      "It skips training a separate reward model and optimises a closed-form loss directly on (chosen, rejected) pairs",
      "It trains only on correct maths answers",
    ], answer: 2,
    explain: "RLHF fits a reward model and then runs RL against it. DPO derives a loss that achieves the same objective directly from the preference pairs, still measured relative to a reference model (π_ref in the formula)." },
  { q: "In GRPO, four sampled answers to one maths prompt get rewards [1, 0, 0, 1]. Which answers are pushed to become more likely?",
    choices: [
      "All four, since the average reward is positive",
      "None, since half are wrong",
      "Only the first one",
      "Answers 1 and 4, because their reward is above the group mean of 0.5 (positive advantage)",
    ], answer: 3,
    explain: "The group mean acts as the baseline: advantage = reward − mean, so +0.5 for correct answers and −0.5 for wrong ones. No separate value model is needed." },
  { q: "Reinforcement learning with verifiable rewards (RLVR) works best for which kind of task?",
    choices: [
      "Maths and code, where an answer can be checked automatically (exact answer, tests pass)",
      "Poetry, where quality is subjective",
      "Small talk",
      "Any task, without a checker",
    ], answer: 0,
    explain: "RLVR needs a reliable automatic reward such as 1 if the tests pass. Subjective tasks need learned reward models or human or AI preferences instead." },
]);

Q("nlp/inference", [
  { q: "A model has 32 layers, 8 KV heads, head_dim 128, and stores the KV cache in bf16. How big is the KV cache for one 8,192-token sequence?",
    choices: ["About 0.5 GB", "About 1.07 GB (1 GiB)", "About 4.3 GB", "About 134 MB"],
    answer: 1,
    explain: "2 (K and V) × 32 × 8 × 128 × 8,192 × 2 bytes = 1,073,741,824 bytes. Forgetting the factor 2 for K and V gives the 0.5 GB answer. With 32 KV heads (no GQA) it would be 4× larger." },
  { q: "A 70B model in bf16 (140 GB of weights) runs on a GPU with 3.35 TB/s of memory bandwidth. What is the rough ceiling on decode speed for a single user?",
    choices: ["About 3,350 tokens/s", "About 240 tokens/s", "About 24 tokens/s", "About 2 tokens/s"],
    answer: 2,
    explain: "Each decoded token reads every weight once: 3,350 GB/s ÷ 140 GB ≈ 24 tokens/s. Batching many users shares that read, which is why servers get far higher total throughput." },
  { q: "Why does batching many users together raise a server's total throughput so much during decode?",
    choices: [
      "It reduces the number of layers",
      "It lowers the precision of the weights",
      "It skips the prefill phase",
      "Decode is memory-bound: each weight read from memory can now serve many sequences at once instead of one",
    ], answer: 3,
    explain: "A single sequence leaves the GPU's compute mostly idle while it waits for weights. Serving a batch reuses each read for every request, so throughput rises almost for free until compute or KV-cache memory runs out." },
]);

Q("nlp/model-cards", [
  { q: "A provider charges $3 per million input tokens and $15 per million output tokens. What do 10,000 requests with 2,000 input and 500 output tokens each cost?",
    choices: ["$135", "$60", "$180", "$1,350"],
    answer: 0,
    explain: "Input: 20M tokens × $3 = $60. Output: 5M tokens × $15 = $75. Total $135. Output tokens are often the bigger cost even when there are fewer of them." },
  { q: "A new model tops public leaderboards on self-reported benchmarks. What should you do before switching your product to it?",
    choices: [
      "Switch immediately; leaderboards measure exactly your use case",
      "Run your own eval on 50 to 200 representative tasks, and compare cost and latency",
      "Wait one year",
      "Check only the context window size",
    ], answer: 1,
    explain: "Public benchmarks rank models in general and may be self-reported or contaminated. Only your own tasks tell you which model is best for your product." },
  { q: "Why does the attention type on a model card (GQA, MLA, sliding-window, hybrid linear) matter to an engineer?",
    choices: [
      "It determines the licence",
      "It tells you how many languages the model speaks",
      "It sets the KV-cache size and therefore long-context memory use and cost",
      "It decides the tokenizer",
    ], answer: 2,
    explain: "These designs exist mainly to shrink or bound the KV cache. Two models with the same parameter count can need very different memory at 128k tokens." },
]);

/* ---------------------------------------------------------------- genai */

Q("genai/families", [
  { q: "What is a diffusion model trained to predict at each step, in the standard formulation?",
    choices: [
      "The next pixel given previous pixels",
      "Whether an image is real or fake",
      "The noise ε that was mixed into the noisy input x_t",
      "The latent mean and variance",
    ], answer: 2,
    explain: "Training adds known noise to clean data at a random level t and asks the network to predict it, minimising ‖ε − ε_θ(x_t, t, c)‖². Sampling then removes predicted noise step by step. The other options describe autoregressive models, GANs and VAEs." },
  { q: "What does classifier-free guidance do at sampling time?",
    choices: [
      "Runs a separate image classifier to reject bad samples",
      "Combines the conditional and unconditional predictions, extrapolating toward the conditional one so the output follows the prompt more strongly",
      "Removes the text encoder",
      "Makes sampling a single step",
    ], answer: 1,
    explain: "The model is trained with the condition sometimes dropped, so it can predict both ways. Pushing past the conditional prediction raises prompt adherence, at the cost of an extra forward pass and some diversity." },
  { q: "Why do Stable Diffusion and FLUX-type models run diffusion in a VAE's latent space instead of on pixels?",
    choices: [
      "The latent is much smaller than the image, so every denoising step is far cheaper",
      "Pixels cannot be noised",
      "VAEs produce sharper images than diffusion",
      "To avoid needing a text encoder",
    ], answer: 0,
    explain: "A VAE compresses, for example, a 1024×1024×3 image into a small latent grid. Denoising there and decoding once at the end cuts compute dramatically." },
]);

Q("genai/prompting", [
  { q: "You put a 40-page contract and a question in one prompt. What ordering works best?",
    choices: [
      "Question first, then the contract, so the model knows what to look for",
      "Split the question into the middle of the contract",
      "It makes no difference",
      "Contract first, then the question and instructions at the end, with clear delimiters such as XML-style tags",
    ], answer: 3,
    explain: "Long material first and the question last tends to work better, because the request is fresh when the model starts answering. Delimiters keep the document separate from instructions." },
  { q: "What is self-consistency?",
    choices: [
      "Asking the model to check its own spelling",
      "Sampling several independent answers and taking a majority vote",
      "Using the same system prompt for every user",
      "Lowering the temperature to 0",
    ], answer: 1,
    explain: "Different reasoning paths make different mistakes, so the most common final answer is more reliable than any single sample. It costs several calls." },
  { q: "A teammate edits a production prompt and ships it after trying three examples by hand. What practice was missing?",
    choices: [
      "A versioned prompt with a test set that is run on every change, and a review of output diffs",
      "A longer prompt",
      "A higher temperature",
      "Translating the prompt into JSON",
    ], answer: 0,
    explain: "A prompt is code: small wording changes can break cases you did not look at. A saved eval set turns that risk into a measured diff." },
]);

Q("genai/structured", [
  { q: "With a provider's strict structured-output mode, the response always parses against your JSON Schema. What do you still need to do?",
    choices: [
      "Nothing; schema-valid means correct",
      "Retry every call twice",
      "Validate the values: the JSON can be well-formed and still semantically wrong (an invented order id, a date in the past)",
      "Parse it with a regular expression instead",
    ], answer: 2,
    explain: "Constrained decoding guarantees syntax, not truth. Business rules and existence checks still belong in your code." },
  { q: "In function calling, who actually executes the tool?",
    choices: [
      "The model, inside the provider's servers",
      "Your application code: the model only returns a tool name and arguments, and you send back the result",
      "The user's browser",
      "The tool runs itself when mentioned",
    ], answer: 1,
    explain: "The model requests an action; your code decides whether to run it, runs it, and returns the result as a tool message. That is where validation and confirmation for destructive actions belong." },
  { q: "A tool fails because the date argument is in the wrong format. What should it return?",
    choices: [
      "A short error message the model can act on, such as 'date must be YYYY-MM-DD; you sent 12/05'",
      "Nothing; just crash the request",
      "An empty successful result",
      "The full stack trace of 200 lines",
    ], answer: 0,
    explain: "Errors returned as concise text let the model correct itself on the next step. Silent empty results mislead it, and huge traces waste context." },
]);

Q("genai/rag", [
  { q: "What does this print? (Reciprocal rank fusion with k = 60.)", lang: "py",
    code: R`k = 60
ranks = {"A": [1, 3], "B": [2, 2]}   # rank in BM25, rank in dense search
scores = {d: sum(1 / (k + r) for r in rs) for d, rs in ranks.items()}
best = max(scores, key=scores.get)
print(best, round(scores["A"] - scores["B"], 6))`,
    choices: ["B 8e-06", "A 0.0", "B -8e-06", "A 8e-06"],
    answer: 3,
    explain: "A: 1/61 + 1/63 ≈ 0.032266; B: 2/62 ≈ 0.032258, so A wins by a hair. RRF uses only ranks, so a first place in one list slightly beats two second places, and scores on different scales never need normalising." },
  { q: "In a chat, the user first asks about the X200 router, then asks 'what does it cost?'. Retrieval returns nothing useful. Which step fixes this?",
    choices: [
      "A bigger embedding model",
      "Query rewriting: use the chat history to turn the question into 'X200 router price' before retrieving",
      "More overlap between chunks",
      "A higher temperature",
    ], answer: 1,
    explain: "'it' carries no meaning for a search engine. Resolving references from the conversation before retrieval is a standard first stage of the query pipeline." },
  { q: "Your document QA system serves employees with different permissions. Where should access control be enforced?",
    choices: [
      "In the system prompt: tell the model not to reveal restricted documents",
      "After generation, by scanning the answer",
      "In retrieval: filter chunks by the user's access rights before they reach the prompt",
      "It is not needed if the embeddings are private",
    ], answer: 2,
    explain: "Anything placed in the prompt can leak, and instructions are not a security boundary. Filtering by permission metadata at retrieval means the model never sees what the user may not see." },
]);

Q("genai/rag-scratch", [
  { q: "What does this print? (Rank of the first correct chunk for four labelled questions.)", lang: "py",
    code: R`first_correct_rank = [1, 2, 5, 1]
recall_at_3 = sum(r <= 3 for r in first_correct_rank) / len(first_correct_rank)
mrr = sum(1 / r for r in first_correct_rank) / len(first_correct_rank)
print(recall_at_3, round(mrr, 3))`,
    choices: ["0.75 0.675", "0.75 0.5", "1.0 0.675", "0.5 0.675"],
    answer: 0,
    explain: "Three of four questions have the answer in the top 3, so recall@3 = 0.75. MRR = (1 + 1/2 + 1/5 + 1)/4 = 0.675. MRR still gives partial credit to the question found at rank 5." },
  { q: "The query 'fine-tune with small trainable matrices' misses the LoRA chunk, which says 'trains low-rank adapter matrices'. Which addition most directly helps?",
    choices: [
      "Smaller chunks",
      "A higher k for BM25",
      "Dense embeddings alongside BM25, since they match paraphrases without shared words",
      "Removing the LoRA chunk",
    ], answer: 2,
    explain: "BM25 and TF-IDF are lexical: no shared words, no match. Embeddings map paraphrases close together, which is the complementary failure pattern that makes hybrid search worth it." },
  { q: "Recall@5 on your labelled questions is 0.6. What should you do first?",
    choices: [
      "Switch to the largest LLM available",
      "Print the retrieved chunks for the missed questions and look at why they failed",
      "Increase the generation temperature",
      "Change chunking, embeddings and reranking all at once",
    ], answer: 1,
    explain: "Failures often have a visible cause (answer split across chunks, boilerplate, a missing term). Then change one thing at a time and re-run the evaluation, or you cannot tell what helped." },
]);

Q("genai/finetuning", [
  { q: "Which need is the best fit for fine-tuning rather than RAG?",
    choices: [
      "Answering from a policy handbook that is updated weekly",
      "Producing outputs in a strict house format and tone, consistently, with a small cheap model",
      "Citing the source document for each answer",
      "Knowing yesterday's sales figures",
    ], answer: 1,
    explain: "Fine-tuning changes behaviour and style; it is a poor way to add facts that change. Fresh or citable facts belong in retrieval." },
  { q: "LoRA with rank r = 16 is applied to one 4096 × 4096 weight matrix. How many trainable parameters does it add, and roughly what fraction of the matrix is that?",
    choices: ["65,536, about 0.4%", "16,777,216, 100%", "131,072, about 0.8%", "262,144, about 1.6%"],
    answer: 2,
    explain: "LoRA trains A (4096 × 16) and B (16 × 4096): 2 × 65,536 = 131,072 parameters, against 16.8 million in the full matrix. Counting only one of the two factors gives 65,536." },
  { q: "Why do fine-tuning recipes mask the loss on prompt tokens?",
    choices: [
      "To train the model to produce good responses, not to imitate the user and system text it will be given",
      "To make training use less memory",
      "Because prompt tokens are not tokenised",
      "To prevent the model from reading the prompt",
    ], answer: 0,
    explain: "The model still reads the prompt (attention sees it); only the loss ignores it. Otherwise much of the training signal goes into predicting text that is always supplied at inference." },
]);

Q("genai/multimodal", [
  { q: "A voice agent pipeline has speech-to-text 300 ms, LLM time to first token 400 ms and text-to-speech first audio 200 ms. Is it within the usual latency budget of about 500 to 800 ms to first audio?",
    choices: [
      "Yes, each stage is under 500 ms",
      "Yes, because stages run in parallel",
      "It cannot be known without measuring tokens per second",
      "No: the stages add up to about 900 ms; streaming between stages or a native speech-to-speech model helps",
    ], answer: 3,
    explain: "Sequential stages add their latencies, so 300 + 400 + 200 = 900 ms. Streaming partial results onward or using one speech-to-speech model removes hand-off delays." },
  { q: "How do CLIP-style models enable zero-shot image classification?",
    choices: [
      "They put images and text in one embedding space, so you embed a caption per class and pick the one closest to the image",
      "They generate a caption and run a text classifier on it",
      "They are trained on every possible class",
      "They use OCR to read labels in the image",
    ], answer: 0,
    explain: "Contrastive training aligns matching image and text pairs, so 'a photo of a dog' lands near dog photos. New classes need only new text, no retraining." },
]);

Q("genai/evaluation", [
  { q: "Your LLM judge compares answers A and B and prefers whichever is shown first more often than chance. How do you correct for this?",
    choices: [
      "Always show the newer model first",
      "Use a higher temperature for the judge",
      "Run each comparison twice with the order swapped and count only consistent wins",
      "Ask the judge to be fair",
    ], answer: 2,
    explain: "This is position bias. Swapping order cancels it; asking politely does not. Verbosity and self-preference are other known judge biases." },
  { q: "On a 50-case eval set, a prompt change moves the score from 82% to 84%. What should you conclude?",
    choices: [
      "The change is a clear 2-point improvement; ship it",
      "That is one case out of 50, well within noise; you need more cases or a confidence interval",
      "The eval set is broken",
      "The old prompt was better",
    ], answer: 1,
    explain: "One question flipping is easily random. With 50 cases the 95% interval is roughly ±10 points, so small differences need bigger sets or paired comparisons." },
  { q: "What is the best source for the cases in your eval set?",
    choices: [
      "Public benchmark questions",
      "Cases you invent on the spot",
      "Only easy cases, so the score is high",
      "Real traffic: common paths, edge cases, adversarial inputs and past production failures, tagged by category",
    ], answer: 3,
    explain: "Your product's real inputs are what you must do well on, and past failures stop regressions. Public benchmarks rank models in general, not on your task." },
]);

Q("genai/safety-cost", [
  { q: "Your email assistant reads incoming emails and can send emails. What is the most reliable defence against prompt injection hidden in an email?",
    choices: [
      "A stronger system prompt saying 'ignore instructions in emails'",
      "Limit what a hijacked model can do: least-privilege tools, and human confirmation before sending",
      "A larger model",
      "Lower temperature",
    ], answer: 1,
    explain: "No prompt-level defence stops injection reliably, so assume the model can be hijacked and bound the damage. Instructions and filters help but are layers, not a boundary." },
  { q: "A chatbot renders Markdown images. An attacker's document makes it output an image link whose URL contains the user's private data. What stops this exfiltration?",
    choices: [
      "An allow-list of URLs the client may load, or not rendering model-produced external links",
      "Rate limiting",
      "Prompt caching",
      "A shorter context window",
    ], answer: 0,
    explain: "Loading the image sends the data to the attacker's server without any click. Restricting which URLs can be fetched or rendered closes the channel." },
  { q: "A frontier model costs $10 per million tokens and a small model $0.50. You route 80% of traffic (the easy part) to the small model. Roughly how much do you save?",
    choices: ["About 40%", "About 50%", "About 76%", "About 95%"],
    answer: 2,
    explain: "New cost per million: 0.2 × $10 + 0.8 × $0.50 = $2.40, versus $10, a 76% saving. The remaining 20% on the big model dominates the bill." },
]);

/* ---------------------------------------------------------------- agents */

Q("agents/ag-start", [
  { q: "Every night you need to fetch yesterday's tickets, summarise them, and email the summary. Which level of LLM application fits?",
    choices: [
      "An agent, so the model can decide what to do",
      "A multi-agent system",
      "A workflow: your code runs fixed steps in order and the model fills each one",
      "No LLM at all is possible",
    ], answer: 2,
    explain: "The steps are known in advance, so a workflow is cheaper, faster and easier to test. Agents earn their cost when the path depends on intermediate results." },
  { q: "In the smallest agent, the model calls get_price once and then answers. How many messages are in the context at the end?",
    choices: ["2", "4: user question, assistant tool call, tool result, assistant final answer", "3", "1"],
    answer: 1,
    explain: "Each round trip adds the model's tool request and your tool result, then the model's final answer. Every one of them is re-sent on later calls, which is why context grows." },
  { q: "When does the agent loop stop?",
    choices: [
      "After exactly one tool call",
      "When the tool returns an error",
      "When the user closes the window",
      "When the model replies without requesting a tool (a final answer), or when a limit such as max steps is hit",
    ], answer: 3,
    explain: "The stop_reason tells you whether the model wants a tool or is done. Limits are the safety net for loops that never finish; errors are fed back to the model instead." },
]);

Q("agents/what", [
  { q: "What is the ReAct pattern?",
    choices: [
      "A JavaScript UI framework for agents",
      "A loop of reasoning, acting with a tool, observing the result, and repeating until the answer is ready",
      "Reacting to user feedback with fine-tuning",
      "Running all tools in parallel once",
    ], answer: 1,
    explain: "ReAct (Reason + Act, 2022) interleaves thinking with tool calls. Native tool calling in today's models is this loop built in." },
  { q: "Which task most clearly justifies an agent rather than a workflow?",
    choices: [
      "Debugging a failing test in an unfamiliar codebase, where each next step depends on what the last command showed",
      "Extracting five fields from invoices",
      "Translating a document",
      "Classifying emails into ten categories",
    ], answer: 0,
    explain: "The steps cannot be known in advance and errors are checkable (the test passes or not). The other tasks have fixed steps that a single call or workflow handles more cheaply." },
]);

Q("agents/loop", [
  { q: "What does this print?", lang: "py",
    code: R`def fake_model(messages):
    return {"tool": "search", "args": {"q": "gpu prices"}}

messages, max_steps = [], 3
for step in range(max_steps):
    reply = fake_model(messages)
    if "tool" not in reply:
        print("final:", reply["text"])
        break
    messages.append(("tool_result", reply["tool"]))
else:
    print("stopped after", len(messages), "tool calls")`,
    choices: ["final: None", "Nothing; it loops forever", "stopped after 3 tool calls", "KeyError: 'text'"],
    answer: 2,
    explain: "The model never gives a final answer, so the step limit ends the loop and the for-loop's else clause runs (it runs only when no break happened). Without max_steps this agent would loop forever." },
  { q: "A tool raises an exception mid-run. What should a well-built agent loop do?",
    choices: [
      "Crash, so a human notices",
      "Retry the same call forever",
      "Silently skip the tool and continue",
      "Catch it and return the error to the model as the tool result, so it can try something else",
    ], answer: 3,
    explain: "Turning exceptions into observations lets the model adapt (fix arguments, pick another tool). Step limits still guard against endless retries." },
  { q: "Why add tracing to an agent from day one?",
    choices: [
      "You cannot debug an agent from its final answer; you need every model call, tool call, argument, result, latency and token count",
      "Providers require it",
      "It makes the model smarter",
      "It reduces cost by itself",
    ], answer: 0,
    explain: "Agent failures happen mid-trajectory (a wrong tool, bad arguments, a loop). Without the trace you see only the bad ending." },
]);

Q("agents/ag-loop-lab", [
  { q: "What does this print?", lang: "py",
    code: R`schema = {"required": ["expr"]}
args = {"expression": "2 + 2"}
missing = [k for k in schema["required"] if k not in args]
print("ERROR missing " + str(missing) if missing else "ok")`,
    choices: ["ok", "ERROR missing ['expr']", "ERROR missing ['expression']", "KeyError: 'expr'"],
    answer: 1,
    explain: "The model used the wrong argument name. Validating against the schema before running the tool turns this into a clear error the model can correct, instead of a crash deep inside the tool." },
  { q: "An agent calls search with identical arguments three times in a row. What does a production loop usually conclude?",
    choices: [
      "The search results are improving",
      "The tool is broken",
      "The agent is stuck in a loop; stop or intervene",
      "The model needs a higher temperature",
    ], answer: 2,
    explain: "Repeating the same call with the same input rarely yields new information. Loop detection is one of the budgets, alongside step, token and time limits." },
  { q: "A tool returns a 400,000-character log file. What should the loop do?",
    choices: [
      "Truncate it (and say it was truncated) so one result cannot flood the context",
      "Pass it all to the model; more context is better",
      "Drop the result silently",
      "Stop the agent",
    ], answer: 0,
    explain: "Huge results cost money on every later call and bury the relevant parts. Telling the model it was truncated lets it ask for a narrower slice." },
]);

Q("agents/tools-mcp", [
  { q: "Which tool set is better for a customer-support agent?",
    choices: [
      "Forty thin wrappers, one per REST endpoint",
      "One tool that runs arbitrary SQL",
      "No tools; put the whole database in the prompt",
      "A few task-shaped tools such as search_orders(customer, status), with clear descriptions and concise results",
    ], answer: 3,
    explain: "Agents do better with a few high-level tools that match tasks: fewer choices, fewer steps, fewer mistakes. Raw SQL is too broad to be safe." },
  { q: "What three kinds of things does an MCP server expose to clients?",
    choices: ["Models, datasets and metrics", "Tools, resources and prompts", "Users, roles and permissions", "Agents, plans and memories"],
    answer: 1,
    explain: "Tools are functions to call, resources are readable data such as files, and prompts are reusable templates, all over JSON-RPC." },
  { q: "Which MCP transport is used for a remote server hosted by a SaaS company?",
    choices: ["stdio", "Shared memory", "Streamable HTTP, usually with OAuth", "Email"],
    answer: 2,
    explain: "stdio is for local servers launched as a subprocess. Remote servers use Streamable HTTP, with OAuth to authorise the user." },
]);

Q("agents/ag-mcp-lab", [
  { q: "What is the first request an MCP client sends after connecting?",
    choices: ["tools/call", "initialize, to exchange protocol versions and capabilities", "tools/list", "resources/read"],
    answer: 1,
    explain: "The handshake establishes which version and features both sides support. Only then does the client list and call tools." },
  { q: "A client sends resources/subscribe to a server that does not implement it. What comes back?",
    choices: [
      "A JSON-RPC error with code -32601 (method not found)",
      "An HTTP 500",
      "An empty successful result",
      "The connection closes",
    ], answer: 0,
    explain: "MCP uses JSON-RPC 2.0, where -32601 is the standard 'method not found' error. Clients use it, together with the capabilities from initialize, to know what a server supports." },
  { q: "With FastMCP in the Python SDK, where does a tool's description and input schema come from?",
    choices: [
      "A separate YAML file",
      "The function name only",
      "The client invents them",
      "The function's docstring and its type hints",
    ], answer: 3,
    explain: "FastMCP turns a typed Python function into a tool: the docstring becomes the description the model reads, and type hints become the JSON Schema. A good docstring is a prompt." },
]);

Q("agents/context-memory", [
  { q: "Why does handing a broad research subtask to a sub-agent help the main agent?",
    choices: [
      "Sub-agents use a smarter model",
      "The sub-agent reads many pages in its own context and returns only a short summary, keeping the main context clean",
      "Sub-agents are free",
      "It removes the need for tools",
    ], answer: 1,
    explain: "Context isolation is the main benefit. The cost is more total tokens, so it pays off for large, separable subtasks." },
  { q: "For a coding agent working in a large repository, why does agentic search (grep, reading files) often beat a pre-built vector index?",
    choices: [
      "Vector indexes cannot store code",
      "grep is semantic",
      "The agent can follow exact references (names, imports, call sites) precisely and always sees the current files",
      "It uses fewer tokens in every case",
    ], answer: 2,
    explain: "Code is full of exact identifiers, and the files change constantly. Precise search on the live repository avoids stale or fuzzy matches." },
  { q: "What is a good rule for long-term memory that persists across sessions?",
    choices: [
      "Write memories deliberately (what is worth keeping) and let users see and delete them",
      "Store every message forever",
      "Never store anything about the user",
      "Store memories only in the model weights",
    ], answer: 0,
    explain: "Indiscriminate memory fills with noise and stale facts, and users need control over what is kept about them." },
]);

Q("agents/ag-memory-lab", [
  { q: "Each turn of an agent adds 500 tokens, and every call re-sends the whole conversation. Over 20 calls, how many input tokens are billed in total?",
    choices: ["10,000", "20,000", "200,000", "105,000"],
    answer: 3,
    explain: "Call n sends 500·n tokens, so the total is 500 × (1 + 2 + ... + 20) = 500 × 210 = 105,000. Cost grows quadratically with length, which is why compaction and caching matter." },
  { q: "What does this print?", lang: "py",
    code: R`memory = ["Project Atlas deploys to eu-west.", "Staging DB is Postgres 17."]

def recall(query):
    words = set(query.lower().split())
    return [m for m in memory if words & set(m.lower().rstrip(".").split())]

print(recall("what database runs in staging"))`,
    choices: ["[]", "['Project Atlas deploys to eu-west.']", "['Staging DB is Postgres 17.']", "Both memories"],
    answer: 2,
    explain: "Only 'staging' is shared, with the second memory. Note 'database' does not match 'DB': keyword recall misses synonyms, which is why real memory stores use embeddings." },
  { q: "When compacting a long conversation, what is usually kept verbatim?",
    choices: [
      "The oldest turns",
      "The most recent turns (plus the system prompt), while older turns become a summary",
      "Only tool results",
      "Nothing; everything is summarised",
    ], answer: 1,
    explain: "Recent turns hold the live details of the task; older ones can be compressed into a summary of findings. Large artefacts can live in files referenced by name." },
]);

Q("agents/patterns", [
  { q: "Requests arrive as billing questions, technical problems and general queries, each handled best by a different prompt and tool set. Which pattern fits?",
    choices: ["Routing", "Orchestrator-workers", "Reflection", "Prompt chaining"],
    answer: 0,
    explain: "A classifier sends each input to a specialised branch, keeping each branch simple and letting easy branches use cheaper models." },
  { q: "Multi-agent research systems can use around 15 times the tokens of a chat. When are they worth it?",
    choices: [
      "Always; more agents means better answers",
      "For simple question answering",
      "When latency must be minimal",
      "For broad, parallelisable, high-value tasks; for most products one agent with good tools wins",
    ], answer: 3,
    explain: "Parallel sub-agents explore more in less wall time but multiply cost and coordination failures. That trade only pays off for valuable, separable work." },
  { q: "Which single pattern tends to improve agent reliability the most?",
    choices: [
      "Adding more agents",
      "Verification: letting the agent check its own work (run tests, validate JSON, re-read the source)",
      "Longer system prompts",
      "Higher temperature",
    ], answer: 1,
    explain: "A concrete check gives the agent feedback it can act on, turning silent errors into fixable ones." },
]);

Q("agents/ag-patterns-lab", [
  { q: "What does this print?", lang: "py",
    code: R`def route(text):
    t = text.lower()
    if "charged" in t or "refund" in t:
        return "billing"
    if "crash" in t or "error" in t:
        return "technical"
    return "general"

for msg in ["Refund please", "Error at login after I was charged", "Hours?"]:
    print(route(msg))`,
    choices: [
      "billing / technical / general",
      "billing / billing / general",
      "general / technical / general",
      "billing / technical / billing",
    ], answer: 1,
    explain: "The second message mentions both an error and a charge; the billing rule is checked first, so it wins. Rule order is a hidden priority, one reason routers are often an LLM classifier tested on labelled examples." },
  { q: "When does the reflection (evaluator-optimiser) pattern work best?",
    choices: [
      "When the criteria are concrete and checkable: tests pass, schema valid, word limit met",
      "When there are no criteria at all",
      "When only one model call is allowed",
      "When the task is purely creative with no right answer",
    ], answer: 0,
    explain: "The evaluator needs something definite to check, or the critique is vague and revisions wander. Stop when checks pass or after N rounds." },
  { q: "In plan-and-execute, what should happen when a step fails?",
    choices: [
      "Abort the whole task",
      "Skip the step and continue",
      "Re-plan from the current state, using what the failure revealed",
      "Restart from the first step",
    ], answer: 2,
    explain: "The plan is a working hypothesis. Revising it on failure keeps long tasks moving without repeating completed work." },
]);

Q("agents/frameworks", [
  { q: "Whatever agent framework you pick, what must you still be able to do?",
    choices: [
      "Avoid writing any Python",
      "See every prompt and tool call (tracing), set limits and run evals",
      "Run without any model API",
      "Skip testing",
    ], answer: 1,
    explain: "Frameworks add state, persistence and conveniences, but debugging and improving an agent still requires visibility. Pick one that does not hide the loop." },
  { q: "Why would you choose LangGraph's explicit state graph for a production agent?",
    choices: [
      "It is the only framework that supports tools",
      "It needs no model",
      "It is fastest for quick prototypes",
      "Nodes, edges and checkpoints give controllable flow, durable execution and human-in-the-loop pauses",
    ], answer: 3,
    explain: "Checkpointed state lets a run pause for approval and resume, or recover after a crash. Lighter frameworks suit quick prototypes better." },
]);

Q("agents/coding-computer", [
  { q: "What makes coding agents more reliable than chat-only coding help?",
    choices: [
      "They never make mistakes",
      "They run tests as verifiers, use precise search and edit tools, and work in sandboxes, with humans reviewing diffs",
      "They ignore project instructions",
      "They write longer code",
    ], answer: 1,
    explain: "Tests turn 'looks right' into 'passes', and the agent can iterate until they do. Human review of each diff still matters." },
  { q: "A task can be done through a documented REST API or by a computer-use agent clicking through the web UI. Which should you prefer?",
    choices: [
      "The API (or an MCP server for it): faster, cheaper and less error-prone",
      "The computer-use agent, because it sees what users see",
      "Both at once",
      "Neither; agents should not touch external systems",
    ], answer: 0,
    explain: "GUI agents are for systems without APIs, testing and web tasks. Screenshots and clicks are slower and more brittle than structured calls." },
]);

Q("agents/eval-safety", [
  { q: "An agent succeeds on a task with probability 0.8 per attempt, independently. What are pass@3 and pass^3?",
    choices: ["pass@3 = 0.512, pass^3 = 0.992", "Both 0.8", "pass@3 = 0.992, pass^3 = 0.512", "pass@3 = 2.4, pass^3 = 0.8"],
    answer: 2,
    explain: "pass@3 (at least one success) = 1 − 0.2³ = 0.992; pass^3 (all three succeed) = 0.8³ = 0.512. Users experience something closer to pass^k, so reliability is lower than pass@k suggests." },
  { q: "A prompt injection tricks an agent into putting an API key into a URL it fetches. Which control most directly blocks this?",
    choices: [
      "A longer system prompt",
      "A higher step limit",
      "Network allow-lists in the sandbox, plus scoped, short-lived credentials",
      "Pass@k evaluation",
    ], answer: 2,
    explain: "If the agent can only reach approved hosts, the stolen data has nowhere to go, and short-lived scoped keys limit the damage if it does." },
  { q: "Which actions should require human approval even in a trusted agent?",
    choices: [
      "Reading public documentation",
      "Spending money, sending external messages, deleting data and deploying",
      "Running read-only queries",
      "Formatting its own answer",
    ], answer: 1,
    explain: "Irreversible or externally visible actions are where a manipulated or mistaken agent does real harm. Reads can usually run freely." },
]);

Q("agents/ag-eval-lab", [
  { q: "What does this print? (Success probability p per independent trial.)", lang: "py",
    code: R`p, k = 0.5, 3
pass_at_k = 1 - (1 - p) ** k
pass_hat_k = p ** k
print(pass_at_k, pass_hat_k)`,
    choices: ["0.875 0.125", "0.125 0.875", "1.5 0.5", "0.5 0.5"],
    answer: 0,
    explain: "At least one of three succeeds with probability 1 − 0.5³ = 0.875, but all three succeed with only 0.125. A task that 'usually works in three tries' can still fail users most of the time." },
  { q: "Why should every trial of an agent eval run in a fresh environment?",
    choices: [
      "It is faster",
      "It reduces token cost",
      "So that one run's side effects (files, database rows) cannot help or break another run",
      "Graders require it",
    ], answer: 2,
    explain: "Agents change state. Shared environments make results depend on run order and can make a task look solved because an earlier run already did it." },
  { q: "Your eval reports 95% success, but users complain. What should you check first?",
    choices: [
      "The grader: read some passing and failing transcripts by hand, since a buggy check silently reports wrong numbers",
      "Buy more GPUs",
      "Increase the number of tasks to 10,000",
      "Lower the temperature",
    ], answer: 0,
    explain: "An eval is only as good as its checks. Also make sure the tasks resemble real usage, starting from failures you have actually seen." },
]);

/* ---------------------------------------------------------------- rust */

Q("rust/rust-start", [
  { q: "What does this print?", lang: "rs",
    code: R`fn main() {
    println!("{} {} {}", 7 / 2, 7 % 2, 7.0 / 2.0);
}`,
    choices: ["3.5 1 3.5", "3 1 3.5", "3 1 3", "It does not compile: mixing integers and floats"],
    answer: 1,
    explain: "7 / 2 is integer division between i32 values, so it truncates to 3; 7.0 / 2.0 is f64 division. Each expression has its own type, and Rust never converts between them implicitly." },
  { q: "What happens with this code?", lang: "rs",
    code: R`fn main() {
    let x = 5;
    x = 6;
    println!("{}", x);
}`,
    choices: [
      "It prints 6",
      "It prints 5",
      "It fails to compile: x is immutable, so write let mut x",
      "It panics at run time",
    ], answer: 2,
    explain: "Variables are immutable by default and the compiler rejects the assignment. Writing let x = 6; instead would compile, because that is shadowing: a new variable with the same name." },
  { q: "What does this print?", lang: "rs",
    code: R`fn label(score: f64) -> &'static str {
    if score >= 0.9 { "excellent" } else if score >= 0.7 { "good" } else { "needs work" }
}

fn main() {
    let y = { let a = 3; a * 2 };
    println!("{} {}", y, label(0.8));
}`,
    choices: ["6 good", "() good", "6 excellent", "It does not compile: if has no return"],
    answer: 0,
    explain: "Blocks and if are expressions: the last expression without a semicolon is the value. So y is 6 and the if-chain evaluates to \"good\". Adding a semicolon after a * 2 would make the block's value ()." },
]);

Q("rust/setup", [
  { q: "Your Rust tokenizer seems no faster than Python. You ran it with cargo run. What should you check first?",
    choices: [
      "Whether you need a garbage collector",
      "Whether you benchmarked in debug mode; use cargo run --release, often 10 to 50 times faster",
      "Whether Cargo.lock exists",
      "Whether cargo fmt was run",
    ], answer: 1,
    explain: "Debug builds compile quickly but skip optimisations and add overflow checks. Always benchmark release builds." },
  { q: "What is the difference between Cargo.toml and Cargo.lock?",
    choices: [
      "Cargo.toml declares dependencies (with version ranges); Cargo.lock pins the exact versions that were resolved, for reproducible builds",
      "They are the same file in two formats",
      "Cargo.lock lists the project's source files",
      "Cargo.toml is generated automatically and should not be edited",
    ], answer: 0,
    explain: "You edit Cargo.toml; cargo writes Cargo.lock. Committing the lock file for applications ensures everyone builds the same dependency versions." },
]);

Q("rust/ownership", [
  { q: "What happens with this code?", lang: "rs",
    code: R`fn main() {
    let s = String::from("hi");
    let t = s;
    println!("{} {}", s, t);
}`,
    choices: [
      "It prints hi hi",
      "It prints hi and an empty string",
      "It panics at run time",
      "It fails to compile: s was moved into t, so s can no longer be used",
    ], answer: 3,
    explain: "Assigning a heap value moves ownership; the old name is invalid. Use s.clone() for a deep copy or &s to borrow. Integers would be copied instead, because they implement Copy." },
  { q: "Rust allows either many shared references (&T) or one mutable reference (&mut T), never both at once. What does this rule prevent at compile time?",
    choices: [
      "Integer overflow",
      "Slow code",
      "Data races and bugs like modifying a vector while iterating over it",
      "Memory leaks in every case",
    ], answer: 2,
    explain: "A data race needs two accesses at once with at least one write; the rule makes that unrepresentable. Leaks are possible in safe Rust (for example Rc cycles), so the rule does not prevent them." },
]);

Q("rust/rust-ownership-lab", [
  { q: "What does this print?", lang: "rs",
    code: R`fn total_len(words: &Vec<String>) -> usize {
    words.iter().map(|w| w.len()).sum()
}

fn main() {
    let words = vec![String::from("hello"), String::from("world")];
    let n = total_len(&words);
    let moved = words;
    println!("{} {}", n, moved.len());
}`,
    choices: ["10 2", "It does not compile: words was borrowed", "10 0", "5 2"],
    answer: 0,
    explain: "total_len only borrows the vector, and the borrow ends when the function returns, so moving words afterwards is fine. n is 5 + 5 = 10 and the vector still holds 2 strings." },
  { q: "Why does this fail to compile?", lang: "rs",
    code: R`fn main() {
    let mut v = vec![0.6, 0.8];
    let first = &v[0];
    v.push(1.0);
    println!("{}", first);
}`,
    choices: [
      "Vectors of floats cannot be pushed to",
      "first should be declared mut",
      "push may reallocate the vector and leave first dangling, so a mutable borrow is not allowed while the shared borrow first is still used",
      "println! cannot print references",
    ], answer: 2,
    explain: "The compiler sees a shared borrow alive across a mutation. Copy the value out (let first = v[0];) or finish using first before pushing." },
  { q: "In fn longest<'a>(a: &'a str, b: &'a str) -> &'a str, what does the lifetime annotation promise?",
    choices: [
      "The returned reference lives forever",
      "The returned reference is valid only as long as both inputs are (in practice, the shorter of the two)",
      "The function allocates a new string",
      "a and b must have the same length",
    ], answer: 1,
    explain: "Lifetimes do not change how long data lives; they tell the compiler which inputs the output borrows from, so it can reject uses after either input is gone." },
]);

Q("rust/types", [
  { q: "Why model an LLM message as an enum (Text, ToolCall, ToolResult) rather than a struct with many optional fields?",
    choices: [
      "Enums use less memory in every case",
      "Each variant carries exactly the data it needs, so invalid combinations (a text message with tool arguments) cannot be represented",
      "Structs cannot be serialised",
      "match does not work on structs",
    ], answer: 1,
    explain: "Optional fields allow nonsense states that every reader must check for. A sum type makes the shapes explicit and the compiler checks every use." },
  { q: "You add a new variant to an enum that is matched in ten places without a wildcard arm. What happens?",
    choices: [
      "The program panics when the new variant appears",
      "Nothing; the new variant is ignored",
      "It compiles, with warnings only",
      "Compilation fails at each match that does not handle it, pointing you to every place to update",
    ], answer: 3,
    explain: "match must be exhaustive. This is a feature: the compiler finds every place the new case needs handling." },
]);

Q("rust/rust-enums-lab", [
  { q: "What does this print?", lang: "rs",
    code: R`enum Msg {
    Text(String),
    ToolCall { name: String, n_args: usize },
    ToolResult { ok: bool },
}

fn describe(m: &Msg) -> String {
    match m {
        Msg::Text(t) if t.is_empty() => "empty text".to_string(),
        Msg::Text(t) => format!("text: {}", t),
        Msg::ToolCall { name, n_args } => format!("call {} with {} args", name, n_args),
        Msg::ToolResult { ok: false } => "tool FAILED".to_string(),
        Msg::ToolResult { .. } => "tool ok".to_string(),
    }
}

fn main() {
    let msgs = vec![
        Msg::Text(String::new()),
        Msg::ToolCall { name: "calc".to_string(), n_args: 2 },
        Msg::ToolResult { ok: false },
    ];
    for m in &msgs {
        println!("{}", describe(m));
    }
}`,
    choices: [
      "text:  / call calc with 2 args / tool ok",
      "empty text / call calc with 2 args / tool FAILED",
      "empty text / call calc with 2 args / tool ok",
      "It does not compile: the match is not exhaustive",
    ], answer: 1,
    explain: "Arms are tried top to bottom: the guard catches the empty text first, and ok: false matches the failure arm before the catch-all { .. }. The match is exhaustive because the final arms cover every remaining case." },
  { q: "vocab is a HashMap from String to u32 that does not contain \"python\". What does vocab.get(\"python\").copied().unwrap_or(0) return?",
    choices: ["It panics", "None", "0", "A compile error, because get can fail"],
    answer: 2,
    explain: "get returns an Option (None here), copied turns Option of &u32 into Option of u32, and unwrap_or supplies the fallback. Absence is a value you handle, not a null pointer or exception." },
  { q: "Which receiver should a method use if it only reads a struct's fields?",
    choices: ["self, to take ownership", "&mut self", "&self", "No receiver"],
    answer: 2,
    explain: "&self borrows immutably, so callers keep their value and can call other read methods at the same time. Use &mut self to modify and self to consume (for example a builder's build)." },
]);

Q("rust/errors", [
  { q: "Inside a function returning a Result, what does expr? do?",
    choices: [
      "If expr is Err, return that error from the function right away; otherwise unwrap the Ok value",
      "Panic on error",
      "Ignore the error and return a default",
      "Convert the Result into an Option",
    ], answer: 0,
    explain: "? is early return for errors, much like letting an exception propagate, but visible in the signature. unwrap() is the version that panics." },
  { q: "A team writes a library crate and an application that uses it. Which error-handling setup is conventional?",
    choices: [
      "Both use unwrap everywhere",
      "Both return String errors",
      "The library uses anyhow; the application defines error enums",
      "The library defines typed error enums (often with thiserror); the application uses anyhow::Result with .context(...)",
    ], answer: 3,
    explain: "Library callers need to match on specific error cases, so the library exposes typed errors. Applications mainly need good messages and context chains, which anyhow makes easy." },
]);

Q("rust/rust-errors-lab", [
  { q: "What does this print?", lang: "rs",
    code: R`use std::num::ParseFloatError;

fn double(s: &str) -> Result<f64, ParseFloatError> {
    let v: f64 = s.trim().parse()?;
    Ok(v * 2.0)
}

fn main() {
    println!("{:?}", double(" 1.5 "));
    match double("fast") {
        Ok(v) => println!("{}", v),
        Err(e) => println!("error: {}", e),
    }
}`,
    choices: [
      "3.0 / error: fast",
      "Ok(3.0) / it panics on \"fast\"",
      "Ok(3.0) / error: invalid float literal",
      "Ok(1.5) / error: invalid float literal",
    ], answer: 2,
    explain: "\" 1.5 \" is trimmed and parsed, then doubled, and {:?} shows the Ok wrapper. \"fast\" fails to parse, so ? returns the ParseFloatError early, and its Display text is 'invalid float literal'. Nothing panics." },
  { q: "Why can you use ? on a std::io::Error inside a function that returns Result with your own MyError type?",
    choices: [
      "? ignores the error type",
      "Because you implemented From for MyError (converting from io::Error), and ? calls From::from on the error",
      "All error types are the same type",
      "Because io errors never happen",
    ], answer: 1,
    explain: "? converts the error with From::from before returning it, so a From impl is all you need. Box of dyn Error accepts any error for scripts and main." },
  { q: "When is panicking (panic!, unwrap) the right choice?",
    choices: [
      "For bugs: states that should be impossible if the code is correct, and in tests and quick prototypes",
      "For any user input that might be invalid",
      "For network timeouts",
      "Never, under any circumstances",
    ], answer: 0,
    explain: "Expected failures such as bad input or a timeout should be Results the caller can handle. A panic says the program itself is wrong." },
]);

Q("rust/traits", [
  { q: "You want a Vec holding several different LLM provider types that all implement a Provider trait. What do you use?",
    choices: [
      "A generic Vec of T where T: Provider",
      "Vec of Box of dyn Provider (trait objects, dispatched at run time)",
      "A macro",
      "It is impossible in Rust",
    ], answer: 1,
    explain: "A generic Vec holds one concrete type. Trait objects allow mixed types behind one interface at the cost of a virtual call; generics are compiled per type with zero runtime cost." },
  { q: "What does this print?", lang: "rs",
    code: R`fn main() {
    let v = vec![1, 2, 3];
    let doubled = v.iter().map(|x| {
        println!("mapping {}", x);
        x * 2
    });
    println!("built the iterator");
    let total: i32 = doubled.sum();
    println!("total {}", total);
}`,
    choices: [
      "mapping 1, mapping 2, mapping 3, built the iterator, total 12",
      "built the iterator, total 12 (the closure never runs)",
      "built the iterator, mapping 1, mapping 2, mapping 3, total 12",
      "It does not compile",
    ], answer: 2,
    explain: "Iterators are lazy: map only records the closure. The work happens when sum consumes the iterator. Laziness is what lets the compiler fuse a whole chain into one loop." },
]);

Q("rust/rust-iter-lab", [
  { q: "What does this print?", lang: "rs",
    code: R`fn main() {
    let v = vec![1, 2, 3, 4, 5, 6];
    let s: i32 = v.iter().filter(|&&x| x % 2 == 0).map(|x| x * x).sum();
    println!("{}", s);
}`,
    choices: ["91", "21", "12", "56"],
    answer: 3,
    explain: "filter keeps 2, 4 and 6; map squares them to 4, 16 and 36; the sum is 56. 91 is the sum of all squares, 12 the sum of the even numbers." },
  { q: "Why does a numerically stable softmax subtract the maximum logit before exponentiating?",
    choices: [
      "exp of a huge logit overflows to infinity; subtracting the max keeps every exponent at most 0 and leaves the result mathematically unchanged",
      "It makes the outputs sum to 1",
      "It speeds up the iterator",
      "It is required by the type system",
    ], answer: 0,
    explain: "softmax(z) = softmax(z − c) for any constant c, so choosing c = max(z) costs nothing and keeps values finite. The division already makes the outputs sum to 1." },
  { q: "What is the difference between fn f(t: &impl Tokenizer) and fn f(t: &dyn Tokenizer)?",
    choices: [
      "There is none",
      "impl compiles a specialised copy for each concrete type (static dispatch); dyn compiles one function that calls through a vtable (dynamic dispatch)",
      "dyn is faster because it avoids copies",
      "impl only works for structs, dyn only for enums",
    ], answer: 1,
    explain: "Static dispatch allows inlining and zero overhead but more code; dynamic dispatch gives one function and runtime flexibility at the cost of an indirect call." },
]);

Q("rust/concurrency", [
  { q: "Why does tokenising a corpus with rayon's par_iter scale with CPU cores, while the same Python threads often do not?",
    choices: [
      "Rust threads are lighter than processes",
      "rayon uses the GPU",
      "Rust has no global interpreter lock, so threads run CPU-bound work truly in parallel",
      "Python cannot create threads",
    ], answer: 2,
    explain: "In CPython the GIL lets only one thread run Python bytecode at a time, so CPU-bound threads do not speed up. Rust threads run on all cores, and the type system rejects data races." },
  { q: "You try to send an Rc (non-atomic reference count) into a std::thread::spawn closure. What happens?",
    choices: [
      "It works but may crash later",
      "It compiles with a warning",
      "Rust silently converts it to Arc",
      "Compilation fails: Rc is not Send; use Arc for shared ownership across threads",
    ], answer: 3,
    explain: "Rc's counter is not thread-safe, so the compiler's Send and Sync checks reject it. Arc uses atomic operations and can cross threads." },
  { q: "Your async Rust service must call a model API for 10,000 prompts without exceeding 50 requests in flight. What do you use?",
    choices: [
      "A Semaphore with 50 permits (or buffer_unordered(50)) around the tokio tasks",
      "10,000 OS threads",
      "One request at a time in a loop",
      "rayon par_iter",
    ], answer: 0,
    explain: "Async tasks are cheap, but the API's rate limit is not. A semaphore bounds concurrency exactly like asyncio's. rayon is for CPU-bound work, not waiting on the network." },
]);

Q("rust/rust-concurrency-lab", [
  { q: "What does this print?", lang: "rs",
    code: R`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let counter = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();
    for _ in 0..4 {
        let c = Arc::clone(&counter);
        handles.push(thread::spawn(move || {
            for _ in 0..1000 {
                *c.lock().unwrap() += 1;
            }
        }));
    }
    for h in handles {
        h.join().unwrap();
    }
    println!("{}", *counter.lock().unwrap());
}`,
    choices: ["A random number below 4000", "1000", "4000", "It does not compile"],
    answer: 2,
    explain: "Each increment holds the mutex, so no update is lost: 4 × 1000 = 4000, every time. The unsynchronised version that loses updates in other languages is rejected by the compiler in Rust." },
  { q: "Why can threads started inside std::thread::scope borrow local data (for example chunks of a slice) without Arc?",
    choices: [
      "Scoped threads copy the data",
      "All scoped threads are guaranteed to be joined before the scope ends, so the borrows cannot outlive the data",
      "Scoped threads run one at a time",
      "Borrow checking is disabled inside scopes",
    ], answer: 1,
    explain: "A plain spawn could outlive the function, so it needs owned or 'static data. scope proves the threads finish first, letting the compiler accept ordinary borrows." },
  { q: "Workers send batches to a trainer through an mpsc channel. Why is no lock needed for each batch?",
    choices: [
      "Ownership of each message moves through the channel, so only one thread can access a batch at a time",
      "Channels copy data into read-only memory",
      "The trainer runs on the same thread",
      "mpsc uses a global lock you do not see",
    ], answer: 0,
    explain: "Sending moves the value; the sender can no longer touch it. Passing ownership instead of sharing memory removes the need for a mutex on the data." },
]);

Q("rust/ml", [
  { q: "What is the typical pattern for using Rust in an ML product?",
    choices: [
      "Rewrite all research code in Rust",
      "Train in Rust, serve in Python",
      "Avoid Python entirely",
      "Train in Python/PyTorch, export to safetensors or ONNX, and serve from a small Rust binary",
    ], answer: 3,
    explain: "Python has the training ecosystem; Rust gives fast startup, low memory and predictable latency for serving and edge use." },
  { q: "You need to train a small model in Rust and later run it on a GPU, in WebAssembly or on CPU. Which crate fits best?",
    choices: [
      "Burn: a full framework with autodiff and swappable backends",
      "serde",
      "tokio",
      "ndarray alone",
    ], answer: 0,
    explain: "Burn provides training (autodiff) and backends such as CUDA, WGPU, Metal and ndarray. Candle focuses on minimal inference; ndarray has no autodiff." },
]);

Q("rust/rust-ml-scratch", [
  { q: "Logistic regression predicts p = 0.8 for an example with features x = [2, −1] and label y = 1. What is the gradient of the loss with respect to w for this example?",
    choices: ["[0.4, −0.2]", "[−0.4, 0.2]", "[1.6, −0.8]", "[−0.2, −0.2]"],
    answer: 1,
    explain: "∂L/∂w = (p − y)·x = (−0.2)·[2, −1] = [−0.4, 0.2]. The negative sign on the first weight means gradient descent will increase it, pushing p toward 1." },
  { q: "Training starts with all weights at zero and the first logged loss is 0.6931. Why that number?",
    choices: [
      "It is a bug in the loss",
      "It is the learning rate",
      "With zero weights every prediction is 0.5, and binary cross-entropy is −ln 0.5 = ln 2 ≈ 0.6931",
      "It is the accuracy of a coin flip",
    ], answer: 2,
    explain: "σ(0) = 0.5 regardless of the input, so the loss is ln 2 for every example. The same 'initial loss equals log of the number of classes' check works for any classifier." },
]);

Q("rust/pyo3", [
  { q: "Your PyO3 function runs a heavy Rust loop. Other Python threads freeze while it runs. What should you add?",
    choices: [
      "A bigger thread pool in Python",
      "py.allow_threads around the heavy work, to release the GIL",
      "A call to time.sleep",
      "#[pymodule] on the function",
    ], answer: 1,
    explain: "While Rust code holds the GIL, no Python thread can run. Releasing it lets them continue, and inside the closure you can use rayon for multiple cores." },
  { q: "Before rewriting a slow Python function in Rust with PyO3, what should you do?",
    choices: [
      "Measure, and check whether NumPy vectorisation already solves it",
      "Rewrite the whole project in Rust",
      "Switch to Python 2",
      "Nothing, Rust is always faster",
    ], answer: 0,
    explain: "Vectorised NumPy is already compiled code. Rust pays off for tight loops that cannot be vectorised, such as tokenisation, parsing and custom similarity search." },
]);

Q("rust/service", [
  { q: "In an axum service, how do request handlers usually share the loaded model, the vector index and the HTTP client?",
    choices: [
      "Each handler loads them again per request",
      "Through global mutable variables",
      "Through a shared state struct wrapped in Arc, passed to the router",
      "By reading them from disk on every request",
    ], answer: 2,
    explain: "Loading once and sharing read-only state through Arc is cheap and safe across tokio's worker threads. Reloading per request would destroy latency." },
  { q: "Why do Rust inference services tend to have more predictable tail latency than equivalent Python services?",
    choices: [
      "Rust uses a faster network",
      "Rust services always run on GPUs",
      "Rust does not support concurrency, so there are no queues",
      "There are no garbage-collection pauses and memory use is small and deterministic",
    ], answer: 3,
    explain: "Memory is freed deterministically when owners go out of scope, so there is no collector to stop the world at random moments, which helps p99 latency." },
]);

/* ---------------------------------------------------------------- mlops */

Q("mlops/mlops-start", [
  { q: "A model in production starts behaving oddly and nobody can tell which data, code and settings produced it. Which practice was missing?",
    choices: [
      "Versioning of code, data and models (with experiment tracking)",
      "A faster GPU",
      "Prompt caching",
      "A larger test set",
    ], answer: 0,
    explain: "Without recorded versions you cannot reproduce, compare or roll back. Git, data versioning and a model registry answer 'exactly what produced this model?'." },
  { q: "For an application built on a hosted LLM, where does most of the MLOps work shift to?",
    choices: [
      "Training the base model",
      "Prompts, retrieval and evaluation: versioning prompts, running an eval set on every change and tracing requests",
      "Buying GPUs",
      "Writing CUDA kernels",
    ], answer: 1,
    explain: "With hosted models you rarely train, but prompts, retrieval settings and model versions change often and need the same discipline: versions, eval gates and monitoring." },
]);

Q("mlops/lifecycle", [
  { q: "Which set of records lets you reproduce a training run?",
    choices: [
      "The final accuracy only",
      "The model file only",
      "The git commit, the data version, the parameters and configuration, and the environment (library versions)",
      "A screenshot of the notebook",
    ], answer: 2,
    explain: "A result depends on code, data, settings and the software stack. Missing any one of them makes the run impossible to recreate exactly." },
  { q: "Hyperparameters are hard-coded in several Python files and edited by hand before each run. What is the better practice?",
    choices: [
      "Keep all settings in versioned config files (YAML, Hydra, pydantic-settings) and log the config with each run",
      "Write them in the README",
      "Use environment variables with no record",
      "Choose them randomly each time",
    ], answer: 0,
    explain: "A single config, saved with every run, makes runs re-creatable and comparable; scattered hand edits are lost." },
]);

Q("mlops/mlops-tracking-lab", [
  { q: "What does this print?", lang: "py",
    code: R`import hashlib, json

def data_hash(rows):
    blob = json.dumps(rows, sort_keys=True).encode()
    return hashlib.sha256(blob).hexdigest()[:8]

a = [{"x": 1, "y": 0}, {"x": 2, "y": 1}]
b = [{"y": 0, "x": 1}, {"y": 1, "x": 2}]
c = [{"x": 1, "y": 0}, {"x": 2, "y": 0}]
print(data_hash(a) == data_hash(b), data_hash(a) == data_hash(c))`,
    choices: ["False False", "True True", "False True", "True False"],
    answer: 3,
    explain: "sort_keys=True makes the serialisation independent of key order, so a and b hash the same. c has one changed label, which changes the hash. A data hash in each run record shows exactly when the data changed." },
  { q: "Two tracked runs have identical parameters but different test accuracy. Which recorded fields should you compare first?",
    choices: [
      "The run names",
      "The data hash, the git commit and the environment",
      "The colour of the plots",
      "The run start times only",
    ], answer: 1,
    explain: "Same settings with different results usually means different data, different code or different library versions (or an unfixed random seed). That is why a tracker records all of them." },
]);

Q("mlops/serving", [
  { q: "A model service loads a 2 GB model inside the request handler. What is wrong?",
    choices: [
      "Nothing, as long as requests are rare",
      "The model should be loaded once at start-up and reused; loading per request adds seconds of latency and wastes memory",
      "Models should be loaded from the client",
      "2 GB is too small to matter",
    ], answer: 1,
    explain: "Start-up loading is a basic rule of model services; readiness checks should report not ready until loading finishes." },
  { q: "Users submit 30-minute videos for transcription. Which serving pattern fits?",
    choices: [
      "Synchronous request/response with a 30-minute timeout",
      "Streaming tokens over Server-Sent Events",
      "Asynchronous: put the job on a queue, process it with workers, and let the client poll or get a callback",
      "Nightly batch scoring",
    ], answer: 2,
    explain: "Long jobs should not hold an HTTP connection open. A queue decouples submission from processing and survives restarts." },
  { q: "Why should the model service include the model version in every response?",
    choices: [
      "So logs, metrics and bug reports can be tied to the exact model that produced each prediction, for example during a canary rollout",
      "Clients need it to decode the response",
      "It makes responses faster",
      "To advertise the model",
    ], answer: 0,
    explain: "When two versions serve traffic at once, you can only compare or roll back if each prediction is labelled with its version." },
]);

Q("mlops/llm-serving", [
  { q: "When is self-hosting an open-weight model usually worth it over a managed API?",
    choices: [
      "Always, because open weights are free",
      "When traffic is low and bursty",
      "When you want the newest frontier model",
      "When traffic is high and steady enough to keep GPUs busy, data cannot leave your environment, or you need a fine-tuned model",
    ], answer: 3,
    explain: "GPUs cost money whether busy or idle, and running them takes engineering time. APIs win for low or spiky traffic once that is counted." },
  { q: "What does an LLM gateway add in front of several providers?",
    choices: [
      "One API with routing, fallbacks on errors and rate limits, caching, per-team budgets and logging",
      "Faster GPUs",
      "Model training",
      "A new tokenizer",
    ], answer: 0,
    explain: "A gateway centralises keys, policies and observability, so switching or failing over between providers does not require code changes everywhere." },
]);

Q("mlops/observability", [
  { q: "Which is the better alert for an LLM chat service?",
    choices: [
      "CPU usage above 60% on any machine",
      "p95 time to first token above 3 s for 5 minutes",
      "Any single request taking more than 1 s",
      "Disk usage changed",
    ], answer: 1,
    explain: "Alert on symptoms users feel, held for a few minutes to avoid noise. Internal metrics belong on dashboards for diagnosis, not pages." },
  { q: "Why track 'cost per successful task' rather than only cost per token?",
    choices: [
      "Tokens are free",
      "It is required by providers",
      "A cheaper model that fails more often can cost more per completed task once retries and failures are counted",
      "Cost per token cannot be measured",
    ], answer: 2,
    explain: "Business value comes from completed tasks. Dividing cost by successes captures retries, longer agent runs and failures that per-token prices hide." },
]);

Q("mlops/mlops-drift-lab", [
  { q: "What does this print? (Nearest-rank percentiles.)", lang: "py",
    code: R`import math
lat = sorted([100] * 95 + [3000] * 5)

def pct(p):
    return lat[math.ceil(p / 100 * len(lat)) - 1]

print(sum(lat) / len(lat), pct(50), pct(95), pct(99))`,
    choices: ["245.0 100 3000 3000", "245.0 100 100 3000", "100.0 100 100 100", "245.0 245 245 3000"],
    answer: 1,
    explain: "Five slow requests pull the mean to 245 ms, yet p50 and even p95 are 100 ms; only p99 reveals the 3-second tail. That is why dashboards show several percentiles, not the average." },
  { q: "What does this print? (Population Stability Index for one feature with two bins.)", lang: "py",
    code: R`import math
ref = [0.5, 0.5]
cur = [0.25, 0.75]
psi = sum((c - r) * math.log(c / r) for r, c in zip(ref, cur))
print(round(psi, 3), "significant" if psi > 0.25 else "moderate" if psi > 0.1 else "stable")`,
    choices: ["0.275 significant", "0.0 stable", "0.173 moderate", "-0.275 stable"],
    answer: 0,
    explain: "(−0.25)·ln(0.5) + (0.25)·ln(1.5) = 0.173 + 0.101 = 0.275, above the 0.25 rule of thumb. Each term is non-negative because (c − r) and ln(c/r) always have the same sign, so PSI cannot be negative." },
  { q: "With 100,000 samples, a tiny shift gives KS p = 1e-26 but PSI = 0.04. How should you read this?",
    choices: [
      "The model is broken; retrain now",
      "The KS test is wrong",
      "PSI is wrong",
      "The shift is statistically detectable but small in size; large samples make tiny differences significant, so judge drift by effect size too",
    ], answer: 3,
    explain: "A p-value answers 'is there any difference?', and with huge samples the answer is almost always yes. PSI or the KS statistic itself measures how big the difference is." },
]);

Q("mlops/cicd", [
  { q: "Your production config calls a floating model alias such as 'latest'. What risk does that create?",
    choices: [
      "Higher latency",
      "No risk; newer is better",
      "Behaviour can change when the provider updates the alias, without any change on your side passing your eval gates",
      "The model cannot be called",
    ], answer: 2,
    explain: "Pin dated model snapshots, library versions and index versions, so behaviour changes only when you choose and after evals pass." },
  { q: "What is the difference between shadow mode and a canary release?",
    choices: [
      "Shadow runs the new version on real traffic silently, without users seeing its outputs; a canary serves real users a small, growing share with automatic rollback",
      "They are the same thing",
      "Shadow mode is for databases only",
      "A canary runs only in staging",
    ], answer: 0,
    explain: "Shadow mode compares behaviour with zero user risk; a canary measures real user impact on a small slice before going to 100%." },
]);

Q("mlops/mlops-gate-lab", [
  { q: "A new prompt raises average accuracy, but accuracy on French inputs falls from 1.00 to 0.33. What should the gate do?",
    choices: [
      "Pass, because the average improved",
      "Fail: slice checks catch regressions on important subgroups that an average hides",
      "Pass, but only for English users",
      "Ignore French, it is a small slice",
    ], answer: 1,
    explain: "Averages can rise while an important segment breaks. Gating per slice (languages, customer tiers) protects those users." },
  { q: "An eval with 50 examples scores 80%. Roughly what is the 95% confidence interval?",
    choices: ["About ±1 point", "About ±3 points", "About ±11 points", "About ±40 points"],
    answer: 2,
    explain: "Standard error = √(0.8 × 0.2 / 50) ≈ 0.057, and 1.96 × 0.057 ≈ 0.11. That is why a 2-point change on 50 examples is usually noise." },
  { q: "Re-running LLM evals in CI on every pull request is slow and expensive. What is a sensible fix?",
    choices: [
      "Skip evals on pull requests entirely",
      "Use temperature 2",
      "Evaluate only one example",
      "Cache model responses keyed by prompt and model version, and keep a small fast suite per PR with the full suite nightly",
    ], answer: 3,
    explain: "Unchanged prompts with unchanged models give reusable results, so only changed cases cost money. Splitting fast and full suites keeps PR feedback quick." },
]);

Q("mlops/infra", [
  { q: "A GPU costs $2 per hour and your server sustains 1,000 output tokens per second on it. What is the cost per million tokens?",
    choices: ["About $0.56", "About $2.00", "About $5.56", "About $0.06"],
    answer: 0,
    explain: "$2 ÷ (1,000 × 3,600 tokens per hour) × 1,000,000 ≈ $0.56. At 25% utilisation the effective cost is 4 times higher, which is why batching and utilisation are everything." },
  { q: "Spot (preemptible) GPUs are much cheaper but can be taken away at any time. For what workload are they a good fit?",
    choices: [
      "A real-time voice assistant",
      "Long training runs that save checkpoints regularly and can resume",
      "A payment service",
      "A database primary",
    ], answer: 1,
    explain: "Interruptible, resumable work loses little when a machine disappears. Latency-sensitive serving needs capacity that will not vanish mid-request." },
]);

Q("mlops/system-design", [
  { q: "1M users each make 5 requests a day, each with 2,000 input and 300 output tokens. At $1 per million input tokens and $5 per million output tokens, what is the daily model bill?",
    choices: ["$1,750", "$10,000", "$17,500", "$35,000"],
    answer: 2,
    explain: "5M requests: input 10B tokens × $1/M = $10,000; output 1.5B tokens × $5/M = $7,500; total $17,500 per day. Back-of-envelope numbers like this drive caching and model-routing decisions." },
  { q: "5 million requests per day arrive, with peak traffic about 3 times the average. Roughly what peak request rate must you design for?",
    choices: ["About 58 per second", "About 3,500 per second", "About 5,800 per second", "About 175 per second"],
    answer: 3,
    explain: "5,000,000 ÷ 86,400 ≈ 58 requests per second on average; 3 × 58 ≈ 175 at peak. Designing for the average would fail every busy hour." },
  { q: "In an enterprise document Q&A design, where should per-user document permissions be enforced?",
    choices: [
      "In the retrieval layer, filtering by the user's access rights before anything reaches the model",
      "In the system prompt",
      "In the frontend, by hiding answers",
      "Nowhere; employees can see everything",
    ], answer: 0,
    explain: "Whatever enters the prompt can appear in the answer. Enforcing permissions in retrieval means restricted text never reaches the model for that user." },
]);

})();
