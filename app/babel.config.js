const path = require('path');

function toPosixPath(filePath) {
  return filePath.replace(/\\/g, '/');
}

function expoRouterEnvPlugin(api) {
  const t = api.types;
  const appRoot = path.join(__dirname, 'app');
  const projectRoot = __dirname;

  return {
    name: 'car-expo-router-env',
    visitor: {
      MemberExpression(memberPath, state) {
        const object = memberPath.node.object;

        if (!t.isMemberExpression(object)) {
          return;
        }

        if (!t.isIdentifier(object.object, { name: 'process' })) {
          return;
        }

        if (!t.isIdentifier(object.property, { name: 'env' })) {
          return;
        }

        if (
          t.isAssignmentExpression(memberPath.parent) &&
          memberPath.parent.left === memberPath.node
        ) {
          return;
        }

        const key = memberPath.toComputedKey();

        if (!t.isStringLiteral(key)) {
          return;
        }

        const filename = state.filename || state.file?.opts?.filename;

        switch (key.value) {
          case 'EXPO_PROJECT_ROOT':
            memberPath.replaceWith(t.stringLiteral(toPosixPath(projectRoot)));
            return;
          case 'EXPO_ROUTER_ABS_APP_ROOT':
            memberPath.replaceWith(t.stringLiteral(toPosixPath(appRoot)));
            return;
          case 'EXPO_ROUTER_APP_ROOT': {
            if (!filename) {
              return;
            }

            const relativeRoot = path.relative(path.dirname(filename), appRoot) || '.';
            memberPath.replaceWith(t.stringLiteral(toPosixPath(relativeRoot)));
            return;
          }
          case 'EXPO_ROUTER_IMPORT_MODE':
            memberPath.replaceWith(t.stringLiteral('sync'));
            return;
          default:
            return;
        }
      },
    },
  };
}

module.exports = function (api) {
  api.cache(true);

  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
    plugins: [expoRouterEnvPlugin],
  };
};
