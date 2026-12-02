import globals from 'globals';
export default [{files:['src/**/*.js'],ignores:['src/vendor/**'],languageOptions:{globals:globals.browser},rules:{'no-undef':'error','no-unused-vars':['warn',{argsIgnorePattern:'^_'}]}}];
