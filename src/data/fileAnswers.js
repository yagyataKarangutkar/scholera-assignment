export const FILE_ANSWERS = {
  'cs301-mat-14-1': {
    fileId: 'cs301-mat-14-1',
    suggestions: [
      'What is the difference between L1 and L2 regularization?',
      'How do I spot overfitting on a learning curve?',
      'Why do we use a separate validation set?',
    ],
    answers: [
      {
        keywords: ['l1', 'l2', 'lasso', 'ridge', 'penalty', 'regularization'],
        answer:
          'L2 regularization (Ridge) adds the sum of squared weights to the loss, which shrinks all weights smoothly toward zero without forcing them to be exactly zero. L1 regularization (Lasso) adds the sum of absolute weights, which tends to push less useful feature weights to exact zero and produces a sparser model.',
        source: 'Based on slide 9 of this file',
      },
      {
        keywords: ['overfit', 'overfitting', 'learning curve', 'variance', 'gap'],
        answer:
          'On a learning curve, overfitting shows up as low training error paired with noticeably higher validation error. The gap between the two curves stays wide even as the model fits the training data better.',
        source: 'Based on slide 4 of this file',
      },
      {
        keywords: ['validation', 'test', 'split', 'cross', 'select', 'hyperparameter'],
        answer:
          'The validation set is used to compare candidate models and tune hyperparameters such as the regularization strength lambda. Keeping the test set untouched until the end prevents you from accidentally tuning your choices to the test examples.',
        source: 'Based on slide 14 of this file',
      },
    ],
  },
  'cs301-mat-14-2': {
    fileId: 'cs301-mat-14-2',
    suggestions: [
      'Why should we scale features before regularizing?',
      'What happens when lambda is too large?',
      'When is k-fold cross-validation better than a single split?',
    ],
    answers: [
      {
        keywords: ['scale', 'scaling', 'standardize', 'normalize', 'units', 'feature'],
        answer:
          'Regularization penalizes the size of each weight equally, so features measured on smaller scales would otherwise require larger weights and get penalized more heavily. Standardizing each feature to zero mean and unit variance puts all predictors on the same footing.',
        source: 'Based on page 3 of this file',
      },
      {
        keywords: ['lambda', 'large', 'too big', 'underfit', 'underfitting', 'bias'],
        answer:
          'When lambda is set too large, the penalty dominates the data loss and forces the weights close to zero. The resulting model becomes too simple to capture the underlying pattern, causing underfitting on both the training and validation sets.',
        source: 'Based on page 5 of this file',
      },
      {
        keywords: ['fold', 'cross-validation', 'split', 'small', 'dataset'],
        answer:
          'When a dataset is small, a single validation split can be noisy depending on which examples happen to land in the validation fold. K-fold cross-validation averages performance across k different validation splits so model selection is more reliable.',
        source: 'Based on page 7 of this file',
      },
      {
        keywords: ['intercept', 'bias term', 'b0'],
        answer:
          'The intercept term is normally left unpenalized in Ridge and Lasso regression. Penalizing it would shift all predictions toward zero rather than only shrinking the feature slopes.',
        source: 'Based on page 4 of this file',
      },
    ],
  },
  'cs301-mat-14-3': {
    fileId: 'cs301-mat-14-3',
    suggestions: [
      'How do we choose lambda in practice?',
      'Why does elastic net combine L1 and L2?',
      'What should I check before submitting Lab 14?',
    ],
    answers: [
      {
        keywords: ['choose', 'lambda', 'pick', 'grid', 'log', 'tune'],
        answer:
          'In practice, you evaluate a logarithmic grid of candidate lambda values on the validation set or via cross-validation. You then pick the lambda that minimizes validation error, or slightly larger if you prefer a simpler model with similar performance.',
        source: 'Based on 12:40 to 15:10 of this video',
      },
      {
        keywords: ['elastic', 'combine', 'correlated', 'both'],
        answer:
          'When several features are strongly correlated, pure L1 tends to pick one arbitrarily and drop the rest. Elastic net combines L1 and L2 penalties so it can still zero out irrelevant features while sharing weight among correlated ones.',
        source: 'Based on 24:15 to 27:00 of this video',
      },
      {
        keywords: ['lab 14', 'lab', 'submit', 'handout', 'check'],
        answer:
          'Before running your regularization sweep in Lab 14, verify that feature standardization is fitted only on the training split and then applied to validation and test. Fitting the scaler on the full dataset leaks validation statistics into training.',
        source: 'Based on 38:05 to 40:20 of this video',
      },
    ],
  },
};

export function getFileAnswers(fileId) {
  return FILE_ANSWERS[fileId] ?? null;
}

export function matchFileAnswer(fileId, question) {
  const entry = FILE_ANSWERS[fileId];
  if (!entry || !question) return null;
  const normalized = question.toLowerCase();
  for (const item of entry.answers) {
    if (item.keywords.some((kw) => normalized.includes(kw.toLowerCase()))) {
      return {
        answer: item.answer,
        source: item.source,
      };
    }
  }
  return null;
}
