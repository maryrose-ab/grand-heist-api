const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { mkdir, open, rm } = require('node:fs/promises');
const { sequelize } = require('../models');
const repository = require('../repositories/question-set.repository');
const { badRequest, notFound, forbidden, conflict } = require('../errors/app-error');

const coverDirectory = path.join(__dirname, '..', '..', 'uploads', 'covers');
const coverPrefix = '/uploads/covers/';
const coverNamePattern = /^set-\d+-[0-9a-f-]{36}\.(png|jpg)$/;

async function findOrFail(id, options) {
  const questionSet = await repository.findById(id, options);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${id}.`);
  }
  return questionSet;
}

async function findOwnedOrFail(id, user, options) {
  const questionSet = await findOrFail(id, options);
  if (questionSet.host_id !== user.user_id) {
    throw forbidden('This question set belongs to another host.');
  }
  return questionSet;
}

function changeOwnedSet(id, user, change) {
  return sequelize.transaction(async (transaction) => {
    // Lock the parent row before checking sessions or assigning question positions.
    const set = await findOwnedOrFail(id, user, { transaction });
    if (await repository.isUsedInGame(id, transaction)) {
      throw conflict('QUESTION_SET_IN_USE', 'This question set has already been used in a game.');
    }
    return change(set, transaction);
  });
}

function list(user, options) {
  return repository.findAllByHost(user.user_id, options);
}

function get(id, user, includeQuestions) {
  return findOwnedOrFail(id, user, { includeQuestions });
}

function create(data, user) {
  return repository.create({ ...data, host_id: user.user_id });
}

function update(id, changes, user) {
  return changeOwnedSet(id, user, (set, transaction) => repository.update(set, changes, transaction));
}

async function removeCover(url) {
  if (!url?.startsWith(coverPrefix)) return;
  const filename = url.slice(coverPrefix.length);
  if (!coverNamePattern.test(filename)) return;
  try {
    await rm(path.join(coverDirectory, filename), { force: true });
  } catch (error) {
    console.error('Cover cleanup failed:', error.message);
  }
}

async function remove(id, user) {
  const coverUrl = await changeOwnedSet(id, user, async (set, transaction) => {
    await repository.remove(set, transaction);
    return set.cover_url;
  });
  await removeCover(coverUrl);
}

async function uploadCover(id, user, { buffer, extension }) {
  const filename = `set-${id}-${randomUUID()}${extension}`;
  const coverUrl = coverPrefix + filename;
  let fileCreated = false;
  let previousUrl;
  let updated;
  try {
    updated = await changeOwnedSet(id, user, async (set, transaction) => {
      previousUrl = set.cover_url;
      await mkdir(coverDirectory, { recursive: true });
      const file = await open(path.join(coverDirectory, filename), 'wx');
      fileCreated = true;
      try {
        await file.writeFile(buffer);
      } finally {
        await file.close();
      }
      return repository.update(set, { cover_url: coverUrl }, transaction);
    });
  } catch (error) {
    if (fileCreated) await removeCover(coverUrl);
    throw error;
  }
  await removeCover(previousUrl);
  return updated;
}

async function listQuestions(setId, user, options) {
  await findOwnedOrFail(setId, user);
  return repository.listQuestions(setId, options);
}

async function questionOrFail(setId, questionId, transaction) {
  const question = await repository.findQuestion(setId, questionId, transaction);
  if (!question) {
    throw notFound('QUESTION_NOT_FOUND', 'This question could not be found in the set.');
  }
  return question;
}

function checkChoiceCount(type, count) {
  const expected = type === 'TRUE_FALSE' ? 2 : 4;
  if (count !== expected) {
    throw badRequest('INVALID_CHOICE_COUNT', `${type} requires exactly ${expected} choices.`);
  }
}

function correctChoiceIndex(type, choices) {
  checkChoiceCount(type, choices.length);
  if (choices.filter((choice) => choice.is_correct).length !== 1) {
    throw badRequest('INVALID_CORRECT_CHOICE', 'Exactly one choice must be marked correct.');
  }
  return choices.findIndex((choice) => choice.is_correct);
}

function addQuestion(setId, user, { choices, ...fields }) {
  return changeOwnedSet(setId, user, (set, transaction) => {
    const correctIndex = correctChoiceIndex(fields.question_type, choices);
    return repository.appendQuestion(setId, { ...fields, correct_index: correctIndex }, choices, transaction);
  });
}

function updateQuestion(setId, questionId, user, { choices, ...fields }) {
  if (!choices && Object.keys(fields).length === 0) {
    throw badRequest('EMPTY_QUESTION_UPDATE', 'Send at least one editable question field.');
  }

  return changeOwnedSet(setId, user, async (set, transaction) => {
    const question = await questionOrFail(setId, questionId, transaction);
    const type = fields.question_type ?? question.question_type;
    if (choices) {
      fields.correct_index = correctChoiceIndex(type, choices);
    } else {
      checkChoiceCount(type, question.choices.length);
    }
    return repository.updateQuestion(question, fields, choices, transaction);
  });
}

function removeQuestion(setId, questionId, user) {
  return changeOwnedSet(setId, user, async (set, transaction) => {
    const question = await questionOrFail(setId, questionId, transaction);
    await repository.removeQuestion(question, transaction);
  });
}

module.exports = {
  list, get, create, update, remove, uploadCover,
  listQuestions, addQuestion, updateQuestion, removeQuestion,
};
