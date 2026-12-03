var F={title:"add-trailing-comma",repository:"https://github.com/asottile/add-trailing-comma",commit:"73c775a66303f25cbf03b0c2e3c14e71253f198a",sourceRoot:"",license:"MIT",files:{"add_trailing_comma/__init__.py":"","add_trailing_comma/__main__.py":`from __future__ import annotations

from add_trailing_comma._main import main

if __name__ == '__main__':
    raise SystemExit(main())
`,"add_trailing_comma/_ast_helpers.py":`from __future__ import annotations

import ast
import warnings
from typing import Protocol

from tokenize_rt import Offset


def ast_parse(contents_text: str) -> ast.Module:
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        return ast.parse(contents_text.encode())


class _HasOffsetInfo(Protocol):
    @property
    def lineno(self) -> int: ...
    @property
    def col_offset(self) -> int: ...


def ast_to_offset(node: _HasOffsetInfo) -> Offset:
    return Offset(node.lineno, node.col_offset)
`,"add_trailing_comma/_data.py":`from __future__ import annotations

import ast
import collections
import pkgutil
from collections.abc import Iterable
from typing import Callable
from typing import NamedTuple
from typing import Protocol
from typing import TypeVar

from tokenize_rt import Offset
from tokenize_rt import Token

from add_trailing_comma import _plugins


class State(NamedTuple):
    in_fstring: bool = False


AST_T = TypeVar('AST_T', bound=ast.AST)
TokenFunc = Callable[[int, list[Token]], None]
ASTFunc = Callable[[State, AST_T], Iterable[tuple[Offset, TokenFunc]]]

FUNCS: ASTCallbackMapping  # python/mypy#17566
FUNCS = collections.defaultdict(list)  # type: ignore[assignment]


def register(tp: type[AST_T]) -> Callable[[ASTFunc[AST_T]], ASTFunc[AST_T]]:
    def register_decorator(func: ASTFunc[AST_T]) -> ASTFunc[AST_T]:
        FUNCS[tp].append(func)
        return func
    return register_decorator


class ASTCallbackMapping(Protocol):
    def __getitem__(self, tp: type[AST_T]) -> list[ASTFunc[AST_T]]: ...


def visit(
        funcs: ASTCallbackMapping,
        tree: ast.AST,
) -> dict[Offset, list[TokenFunc]]:
    nodes = [(tree, State())]

    ret = collections.defaultdict(list)
    while nodes:
        node, state = nodes.pop()

        tp = type(node)
        for ast_func in funcs[tp]:
            for offset, token_func in ast_func(state, node):
                ret[offset].append(token_func)

        if tp is ast.FormattedValue:
            state = state._replace(in_fstring=True)

        for name in reversed(node._fields):
            value = getattr(node, name)
            if isinstance(value, ast.AST):
                nodes.append((value, state))
            elif isinstance(value, list):
                for value in reversed(value):
                    if isinstance(value, ast.AST):
                        nodes.append((value, state))
    return ret


def _import_plugins() -> None:
    # trigger an import of all of the plugins
    plugins_path = _plugins.__path__
    mod_infos = pkgutil.walk_packages(plugins_path, f'{_plugins.__name__}.')
    for _, name, _ in mod_infos:
        __import__(name, fromlist=['_trash'])


_import_plugins()
`,"add_trailing_comma/_main.py":`from __future__ import annotations

import argparse
import sys
from collections.abc import Iterable
from collections.abc import Sequence

from tokenize_rt import src_to_tokens
from tokenize_rt import Token
from tokenize_rt import tokens_to_src

from add_trailing_comma._ast_helpers import ast_parse
from add_trailing_comma._data import FUNCS
from add_trailing_comma._data import visit
from add_trailing_comma._token_helpers import find_simple
from add_trailing_comma._token_helpers import fix_brace
from add_trailing_comma._token_helpers import START_BRACES


def _changing_list(lst: list[Token]) -> Iterable[tuple[int, Token]]:
    i = 0
    while i < len(lst):
        yield i, lst[i]
        i += 1


def _fix_src(contents_text: str) -> str:
    try:
        ast_obj = ast_parse(contents_text)
    except SyntaxError:
        return contents_text

    callbacks = visit(FUNCS, ast_obj)

    tokens = src_to_tokens(contents_text)
    for i, token in _changing_list(tokens):
        # DEDENT is a zero length token
        if not token.src:
            continue

        # though this is a defaultdict, by using \`.get()\` this function's
        # self time is almost 50% faster
        for callback in callbacks.get(token.offset, ()):
            callback(i, tokens)

        if token.name == 'OP' and token.src in START_BRACES:
            fix_brace(
                tokens, find_simple(i, tokens),
                add_comma=False,
                remove_comma=False,
            )

    return tokens_to_src(tokens)


def fix_file(filename: str, args: argparse.Namespace) -> int:
    if filename == '-':
        contents_bytes = sys.stdin.buffer.read()
    else:
        with open(filename, 'rb') as fb:
            contents_bytes = fb.read()

    try:
        contents_text_orig = contents_text = contents_bytes.decode()
    except UnicodeDecodeError:
        msg = f'{filename} is non-utf-8 (not supported)'
        print(msg, file=sys.stderr)
        return 1

    contents_text = _fix_src(contents_text)

    if filename == '-':
        print(contents_text, end='')
    elif contents_text != contents_text_orig:
        print(f'Rewriting {filename}', file=sys.stderr)
        with open(filename, 'wb') as f:
            f.write(contents_text.encode())

    if args.exit_zero_even_if_changed:
        return 0
    else:
        return contents_text != contents_text_orig


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument('filenames', nargs='*')
    parser.add_argument('--exit-zero-even-if-changed', action='store_true')
    parser.add_argument('--py35-plus', action='store_true')
    parser.add_argument('--py36-plus', action='store_true')
    args = parser.parse_args(argv)

    if args.py35_plus or args.py36_plus:
        print('WARNING: --py35-plus / --py36-plus do nothing', file=sys.stderr)

    ret = 0
    for filename in args.filenames:
        ret |= fix_file(filename, args)
    return ret


if __name__ == '__main__':
    raise SystemExit(main())
`,"add_trailing_comma/_plugins/__init__.py":"","add_trailing_comma/_plugins/_with.py":`from __future__ import annotations

import ast
from collections.abc import Iterable

from tokenize_rt import Offset
from tokenize_rt import Token

from add_trailing_comma._ast_helpers import ast_to_offset
from add_trailing_comma._data import register
from add_trailing_comma._data import State
from add_trailing_comma._data import TokenFunc
from add_trailing_comma._token_helpers import find_simple
from add_trailing_comma._token_helpers import fix_brace


def _fix_with(i: int, tokens: list[Token]) -> None:
    i += 1
    if tokens[i].name == 'UNIMPORTANT_WS':
        i += 1
    if tokens[i].src == '(':
        fix = find_simple(i, tokens)
        # only fix if outer parens are for the with items (next is ':')
        if fix is not None and tokens[fix.braces[-1] + 1].src == ':':
            fix_brace(tokens, fix, add_comma=True, remove_comma=True)


@register(ast.With)
def visit_With(
    state: State,
    node: ast.With,
) -> Iterable[tuple[Offset, TokenFunc]]:
    yield ast_to_offset(node), _fix_with
`,"add_trailing_comma/_plugins/calls.py":`from __future__ import annotations

import ast
import functools
from collections.abc import Iterable

from tokenize_rt import Offset
from tokenize_rt import Token

from add_trailing_comma._ast_helpers import ast_to_offset
from add_trailing_comma._data import register
from add_trailing_comma._data import State
from add_trailing_comma._data import TokenFunc
from add_trailing_comma._token_helpers import find_call
from add_trailing_comma._token_helpers import fix_brace


def _fix_call(
        i: int,
        tokens: list[Token],
        *,
        arg_offsets: set[Offset],
) -> None:
    return fix_brace(
        tokens,
        find_call(arg_offsets, i, tokens),
        add_comma=True,
        remove_comma=True,
    )


@register(ast.Call)
def visit_Call(
        state: State,
        node: ast.Call,
) -> Iterable[tuple[Offset, TokenFunc]]:
    argnodes: list[ast.expr | ast.keyword] = [*node.args, *node.keywords]
    arg_offsets = set()
    for argnode in argnodes:
        offset = ast_to_offset(argnode)
        # multiline strings have invalid position, ignore them
        if offset.utf8_byte_offset != -1:  # pragma: no branch (cpy bug)
            arg_offsets.add(offset)

    # If the sole argument is a generator, don't add a trailing comma as
    # this breaks lib2to3 based tools
    only_a_generator = (
        len(argnodes) == 1 and isinstance(argnodes[0], ast.GeneratorExp)
    )

    if arg_offsets and not only_a_generator and not state.in_fstring:
        func = functools.partial(
            _fix_call,
            arg_offsets=arg_offsets,
        )
        yield ast_to_offset(node), func
`,"add_trailing_comma/_plugins/classes.py":`from __future__ import annotations

import ast
import functools
from collections.abc import Iterable

from tokenize_rt import Offset
from tokenize_rt import Token

from add_trailing_comma._ast_helpers import ast_to_offset
from add_trailing_comma._data import register
from add_trailing_comma._data import State
from add_trailing_comma._data import TokenFunc
from add_trailing_comma._token_helpers import find_call
from add_trailing_comma._token_helpers import fix_brace


def _fix_class(
        i: int,
        tokens: list[Token],
        *,
        arg_offsets: set[Offset],
) -> None:
    fix_brace(
        tokens,
        find_call(arg_offsets, i, tokens),
        add_comma=True,
        remove_comma=True,
    )


@register(ast.ClassDef)
def visit_ClassDef(
        state: State,
        node: ast.ClassDef,
) -> Iterable[tuple[Offset, TokenFunc]]:
    # starargs are allowed in py3 class definitions, py35+ allows trailing
    # commas.  py34 does not, but adding an option for this very obscure
    # case seems not worth it.
    args: list[ast.expr | ast.keyword] = [*node.bases, *node.keywords]
    arg_offsets = {ast_to_offset(arg) for arg in args}

    if arg_offsets:
        func = functools.partial(_fix_class, arg_offsets=arg_offsets)
        yield ast_to_offset(node), func
`,"add_trailing_comma/_plugins/functions.py":`from __future__ import annotations

import ast
import functools
from collections.abc import Iterable

from tokenize_rt import Offset
from tokenize_rt import Token

from add_trailing_comma._ast_helpers import ast_to_offset
from add_trailing_comma._data import register
from add_trailing_comma._data import State
from add_trailing_comma._data import TokenFunc
from add_trailing_comma._token_helpers import find_call
from add_trailing_comma._token_helpers import fix_brace


def _fix_func(
        i: int,
        tokens: list[Token],
        *,
        arg_offsets: set[Offset],
) -> None:
    fix_brace(
        tokens,
        find_call(arg_offsets, i, tokens),
        add_comma=True,
        remove_comma=True,
    )


def visit_FunctionDef(
        state: State,
        node: ast.AsyncFunctionDef | ast.FunctionDef,
) -> Iterable[tuple[Offset, TokenFunc]]:
    args = [*node.args.posonlyargs, *node.args.args]

    if node.args.vararg:
        args.append(node.args.vararg)
    if node.args.kwarg:
        args.append(node.args.kwarg)
    if node.args.kwonlyargs:
        args.extend(node.args.kwonlyargs)

    arg_offsets = {ast_to_offset(arg) for arg in args}

    if arg_offsets:
        func = functools.partial(_fix_func, arg_offsets=arg_offsets)
        yield ast_to_offset(node), func


register(ast.AsyncFunctionDef)(visit_FunctionDef)
register(ast.FunctionDef)(visit_FunctionDef)
`,"add_trailing_comma/_plugins/imports.py":`from __future__ import annotations

import ast
from collections.abc import Iterable

from tokenize_rt import Offset
from tokenize_rt import Token

from add_trailing_comma._ast_helpers import ast_to_offset
from add_trailing_comma._data import register
from add_trailing_comma._data import State
from add_trailing_comma._data import TokenFunc
from add_trailing_comma._token_helpers import find_simple
from add_trailing_comma._token_helpers import Fix
from add_trailing_comma._token_helpers import fix_brace


def _find_import(i: int, tokens: list[Token]) -> Fix | None:
    # progress forwards until we find either a \`(\` or a newline
    for i in range(i, len(tokens)):
        token = tokens[i]
        if token.name == 'NEWLINE':
            return None
        elif token.name == 'OP' and token.src == '(':
            return find_simple(i, tokens)
    else:
        raise AssertionError('Past end?')


def _fix_import(i: int, tokens: list[Token]) -> None:
    fix_brace(
        tokens,
        _find_import(i, tokens),
        add_comma=True,
        remove_comma=True,
    )


@register(ast.ImportFrom)
def visit_ImportFrom(
        state: State,
        node: ast.ImportFrom,
) -> Iterable[tuple[Offset, TokenFunc]]:
    yield ast_to_offset(node), _fix_import
`,"add_trailing_comma/_plugins/literals.py":`from __future__ import annotations

import ast
import functools
from collections.abc import Iterable

from tokenize_rt import NON_CODING_TOKENS
from tokenize_rt import Offset
from tokenize_rt import Token

from add_trailing_comma._ast_helpers import ast_to_offset
from add_trailing_comma._data import register
from add_trailing_comma._data import State
from add_trailing_comma._data import TokenFunc
from add_trailing_comma._token_helpers import find_simple
from add_trailing_comma._token_helpers import Fix
from add_trailing_comma._token_helpers import fix_brace


def _fix_literal(
        i: int,
        tokens: list[Token],
        *,
        one_el_tuple: bool,
) -> None:
    fix_brace(
        tokens, find_simple(i, tokens),
        add_comma=True,
        remove_comma=not one_el_tuple,
    )


@register(ast.Set)
def visit_Set(
        state: State,
        node: ast.Set,
) -> Iterable[tuple[Offset, TokenFunc]]:
    func = functools.partial(_fix_literal, one_el_tuple=False)
    yield ast_to_offset(node), func


@register(ast.List)
def visit_List(
        state: State,
        node: ast.List,
) -> Iterable[tuple[Offset, TokenFunc]]:
    if node.elts:
        func = functools.partial(_fix_literal, one_el_tuple=False)
        yield ast_to_offset(node), func


@register(ast.Dict)
def visit_Dict(
        state: State,
        node: ast.Dict,
) -> Iterable[tuple[Offset, TokenFunc]]:
    if node.values:
        func = functools.partial(_fix_literal, one_el_tuple=False)
        yield ast_to_offset(node), func


def _find_tuple(i: int, tokens: list[Token]) -> Fix | None:
    # tuples are evil, we need to backtrack to find the opening paren
    i -= 1
    while tokens[i].name in NON_CODING_TOKENS:
        i -= 1
    # Sometimes tuples don't even have a paren!
    # x = 1, 2, 3
    if tokens[i].src != '(' and tokens[i].src != '[':
        return None

    return find_simple(i, tokens)


def _fix_tuple(
        i: int,
        tokens: list[Token],
        *,
        one_el_tuple: bool,
) -> None:
    fix_brace(
        tokens,
        _find_tuple(i, tokens),
        add_comma=True,
        remove_comma=not one_el_tuple,
    )


def _fix_tuple_py38(
        i: int,
        tokens: list[Token],
        *,
        one_el_tuple: bool,
) -> None:
    fix = find_simple(i, tokens)

    # for tuples we *must* find a comma, otherwise it is not a tuple
    if fix is None or not fix.multi_arg:
        return

    fix_brace(
        tokens,
        fix,
        add_comma=True,
        remove_comma=not one_el_tuple,
    )


@register(ast.Tuple)
def visit_Tuple(
        state: State,
        node: ast.Tuple,
) -> Iterable[tuple[Offset, TokenFunc]]:
    if node.elts:
        is_one_el = len(node.elts) == 1
        if ast_to_offset(node) == ast_to_offset(node.elts[0]):
            func = functools.partial(_fix_tuple, one_el_tuple=is_one_el)
            yield ast_to_offset(node), func
        else:
            func = functools.partial(_fix_tuple_py38, one_el_tuple=is_one_el)
            yield ast_to_offset(node), func
`,"add_trailing_comma/_plugins/match.py":`from __future__ import annotations

import ast
import functools
import sys
from collections.abc import Iterable

from tokenize_rt import Offset
from tokenize_rt import Token

from add_trailing_comma._ast_helpers import ast_to_offset
from add_trailing_comma._data import register
from add_trailing_comma._data import State
from add_trailing_comma._data import TokenFunc
from add_trailing_comma._token_helpers import find_call
from add_trailing_comma._token_helpers import find_simple
from add_trailing_comma._token_helpers import fix_brace


if sys.version_info >= (3, 10):  # pragma: >=3.10 cover
    def _fix_match_class(
            i: int,
            tokens: list[Token],
            *,
            arg_offsets: set[Offset],
    ) -> None:
        return fix_brace(
            tokens,
            find_call(arg_offsets, i, tokens),
            add_comma=True,
            remove_comma=True,
        )

    @register(ast.MatchClass)
    def visit_MatchClass(
            state: State,
            node: ast.MatchClass,
    ) -> Iterable[tuple[Offset, TokenFunc]]:
        arg_offsets = {ast_to_offset(pat) for pat in node.patterns}
        arg_offsets |= {ast_to_offset(pat) for pat in node.kwd_patterns}
        if arg_offsets:  # can't add commas without args!
            func = functools.partial(_fix_match_class, arg_offsets=arg_offsets)
            yield ast_to_offset(node), func

    def _fix_mapping(i: int, tokens: list[Token]) -> None:
        fix_brace(
            tokens,
            find_simple(i, tokens),
            add_comma=True,
            remove_comma=True,
        )

    def _fix_sequence(i: int, tokens: list[Token], *, n: int) -> None:
        if tokens[i].src not in '[(':
            return  # not actually a braced sequence
        remove_comma = tokens[i].src == '[' or n > 1
        fix_brace(
            tokens,
            find_simple(i, tokens),
            add_comma=True,
            remove_comma=remove_comma,
        )

    @register(ast.MatchMapping)
    def visit_MatchMapping(
            state: State,
            node: ast.MatchMapping,
    ) -> Iterable[tuple[Offset, TokenFunc]]:
        yield ast_to_offset(node), _fix_mapping

    @register(ast.MatchSequence)
    def visit_MatchSequence(
            state: State,
            node: ast.MatchSequence,
    ) -> Iterable[tuple[Offset, TokenFunc]]:
        func = functools.partial(_fix_sequence, n=len(node.patterns))
        yield ast_to_offset(node), func
`,"add_trailing_comma/_plugins/pep695.py":`from __future__ import annotations

import ast
import sys
from collections.abc import Iterable

from tokenize_rt import Offset
from tokenize_rt import Token

from add_trailing_comma._ast_helpers import ast_to_offset
from add_trailing_comma._data import register
from add_trailing_comma._data import State
from add_trailing_comma._data import TokenFunc
from add_trailing_comma._token_helpers import find_simple
from add_trailing_comma._token_helpers import fix_brace


if sys.version_info >= (3, 12):  # pragma: >=3.12 cover
    def _fix_pep695(
        i: int,
        tokens: list[Token],
    ) -> None:
        for n in range(i, len(tokens)):
            token = tokens[n]
            if token.name == 'OP' and token.src == '[':
                return fix_brace(
                    tokens,
                    find_simple(n, tokens),
                    add_comma=True,
                    remove_comma=True,
                )
        else:
            raise AssertionError('Past end?')

    def visit_pep695(
        state: State,
        node: ast.TypeAlias | ast.ClassDef | ast.FunctionDef,
    ) -> Iterable[tuple[Offset, TokenFunc]]:
        if node.type_params:
            yield ast_to_offset(node), _fix_pep695

    register(ast.TypeAlias)(visit_pep695)
    register(ast.ClassDef)(visit_pep695)
    register(ast.FunctionDef)(visit_pep695)
`,"add_trailing_comma/_token_helpers.py":`from __future__ import annotations

from typing import NamedTuple

from tokenize_rt import ESCAPED_NL
from tokenize_rt import NON_CODING_TOKENS
from tokenize_rt import Offset
from tokenize_rt import Token
from tokenize_rt import UNIMPORTANT_WS

NEWLINES = frozenset((ESCAPED_NL, 'NEWLINE', 'NL'))
INDENT_TOKENS = frozenset(('INDENT', UNIMPORTANT_WS))
START_BRACES = frozenset(('(', '{', '['))
END_BRACES = frozenset((')', '}', ']'))


class Fix(NamedTuple):
    braces: tuple[int, int]
    multi_arg: bool
    remove_comma: bool
    initial_indent: int


def find_simple(first_brace: int, tokens: list[Token]) -> Fix | None:
    brace_stack = [first_brace]
    multi_arg = False

    for i in range(first_brace + 1, len(tokens)):
        token = tokens[i]
        if token.name == 'OP' and token.src in START_BRACES:
            brace_stack.append(i)
        elif token.name == 'OP' and token.src in END_BRACES:
            brace_stack.pop()

        if len(brace_stack) == 1 and token.src == ',':
            multi_arg = True

        if not brace_stack:
            break
    else:
        raise AssertionError('Past end?')

    last_brace = i

    # Check if we're actually multi-line
    if (
            # we were single line, but with an extra comma and or whitespace
            tokens[first_brace].line == tokens[last_brace].line and (
                tokens[last_brace - 1].name == UNIMPORTANT_WS or
                tokens[last_brace - 1].src == ','
            )
    ):
        remove_comma = True
    elif tokens[first_brace].line == tokens[last_brace].line:
        return None
    else:
        remove_comma = False

    # determine the initial indentation
    i = first_brace
    while i >= 0 and tokens[i].name not in NEWLINES:
        i -= 1

    if i >= 0 and tokens[i + 1].name in INDENT_TOKENS:
        initial_indent = len(tokens[i + 1].src)
    else:
        initial_indent = 0

    return Fix(
        (first_brace, last_brace),
        multi_arg=multi_arg,
        remove_comma=remove_comma,
        initial_indent=initial_indent,
    )


def find_call(
        arg_offsets: set[Offset],
        i: int,
        tokens: list[Token],
) -> Fix | None:
    # When we get a \`call\` object, the ast refers to it as this:
    #
    #     func_name(arg, arg, arg)
    #     ^ where ast points
    #
    # We care about the closing paren, in order to find it, we first walk
    # until we find an argument.  When we find an argument, we know the outer
    # paren we find is the function call paren
    #
    #     func_name(arg, arg, arg)
    #              ^ outer paren
    first_brace = None
    paren_stack = []
    for i in range(i, len(tokens)):
        token = tokens[i]
        if token.name == 'OP' and token.src == '(':
            paren_stack.append(i)
        # the ast lies to us about the beginning of parenthesized functions.
        # See #3. (why we make sure there's something to pop here)
        elif token.name == 'OP' and token.src == ')' and paren_stack:
            paren_stack.pop()

        if (token.line, token.utf8_byte_offset) in arg_offsets:
            first_brace = paren_stack[0]
            break
    else:
        raise AssertionError('Past end?')

    return find_simple(first_brace, tokens)


def fix_brace(
        tokens: list[Token],
        fix_data: Fix | None,
        add_comma: bool,
        remove_comma: bool,
) -> None:
    if fix_data is None:
        return
    first_brace, last_brace = fix_data.braces

    # Figure out if either of the braces are "hugging"
    hug_open = tokens[first_brace + 1].name not in NON_CODING_TOKENS
    hug_close = tokens[last_brace - 1].name not in NON_CODING_TOKENS
    if (
            # Don't unhug single element things with a multi-line component
            # inside.
            not fix_data.multi_arg and
            tokens[first_brace + 1].src in START_BRACES and
            tokens[last_brace - 1].src in END_BRACES or
            # Don't unhug when containing a single token (such as a triple
            # quoted string).
            first_brace + 2 == last_brace or
            (
                tokens[first_brace + 1].name == 'FSTRING_START' and
                tokens[last_brace - 1].name == 'FSTRING_END'
            ) or
            (
                tokens[first_brace + 1].name == 'TSTRING_START' and
                tokens[last_brace - 1].name == 'TSTRING_END'
            ) or
            # don't unhug if it is a single line
            fix_data.remove_comma
    ):
        hug_open = hug_close = False

    # fix open hugging
    if hug_open:
        new_indent = fix_data.initial_indent + 4

        tokens[first_brace + 1:first_brace + 1] = [
            Token('NL', '\\n'), Token(UNIMPORTANT_WS, ' ' * new_indent),
        ]
        last_brace += 2
        # Adjust indentation for the rest of the things
        min_indent = None
        indents = []
        insert_indents = []
        for i in range(first_brace + 3, last_brace):
            if tokens[i - 1].name == 'NL' and tokens[i].name != 'NL':
                if tokens[i].name != UNIMPORTANT_WS:
                    min_indent = 0
                    insert_indents.append(i)
                else:
                    if min_indent is None:
                        min_indent = len(tokens[i].src)
                    elif len(tokens[i].src) < min_indent:
                        min_indent = len(tokens[i].src)
                    indents.append(i)

        if indents:
            assert min_indent is not None
            for i in indents:
                oldlen = len(tokens[i].src)
                newlen = oldlen - min_indent + new_indent
                tokens[i] = tokens[i]._replace(src=' ' * newlen)
        for i in reversed(insert_indents):
            tokens.insert(i, Token(UNIMPORTANT_WS, ' ' * new_indent))
            last_brace += 1

    # fix close hugging
    if hug_close:
        tokens[last_brace:last_brace] = [
            Token('NL', '\\n'),
            Token(UNIMPORTANT_WS, ' ' * fix_data.initial_indent),
        ]
        last_brace += 2

    # From there, we can walk backwards and decide whether a comma is needed
    i = last_brace - 1
    while tokens[i].name in NON_CODING_TOKENS:
        i -= 1

    # If we're not a hugging paren, we can insert a comma
    if add_comma and tokens[i].src != ',' and i + 1 != last_brace:
        tokens.insert(i + 1, Token('OP', ','))

    # Fix trailing brace to match leading indentation
    back_1 = tokens[last_brace - 1]
    back_2 = tokens[last_brace - 2]
    if (
            back_1.name == UNIMPORTANT_WS and
            back_2.name == 'NL' and
            len(back_1.src) != fix_data.initial_indent
    ):
        indent = fix_data.initial_indent * ' '
        tokens[last_brace - 1] = back_1._replace(src=indent)

    if fix_data.remove_comma:
        start = last_brace
        if tokens[start - 1].name == UNIMPORTANT_WS:
            start -= 1
        if remove_comma and tokens[start - 1].src == ',':
            start -= 1
        del tokens[start:last_brace]
`},paths:[{label:"Python \uC18C\uC2A4\uB97C AST\uB85C \uBCC0\uD658",nodes:["add_trailing_comma._main.main","add_trailing_comma._main.fix_file","add_trailing_comma._main._fix_src","add_trailing_comma._ast_helpers.ast_parse"]},{label:"AST\uB97C \uC21C\uD68C\uD574 \uBCC0\uD658 \uCF5C\uBC31 \uC218\uC9D1",nodes:["add_trailing_comma._main.main","add_trailing_comma._main.fix_file","add_trailing_comma._main._fix_src","add_trailing_comma._data.visit"]},{label:"\uAD04\uD638 \uC8FC\uBCC0\uC758 \uC904\uBC14\uAFC8\uACFC \uB4E4\uC5EC\uC4F0\uAE30 \uC815\uB9AC",nodes:["add_trailing_comma._main.main","add_trailing_comma._main.fix_file","add_trailing_comma._main._fix_src","add_trailing_comma._token_helpers.fix_brace"]}]};var Q="http://www.w3.org/2000/svg";var Z=0;function b(n,e={},a){let t=document.createElementNS(Q,n);for(let[o,i]of Object.entries(e))t.setAttribute(o,i);return a!==void 0&&(t.textContent=a),t}function W(n,e){let a=new Map;for(let t of n.calls)e.has(t.from)&&(a.has(t.from)||a.set(t.from,[]),a.get(t.from).push(t));return a}function H(n,e,a){let t=new Map([[e,null]]),o=[e];for(let i=0;i<o.length;i+=1){let c=o[i];if(c===a){let l=[];for(let s=t.get(c);s;s=t.get(s.from))l.push(s);return l.reverse()}for(let l of n.get(c)??[])l.to==null||t.has(l.to)||(t.set(l.to,l),o.push(l.to))}return null}function U(n,e,a){let t=new Set(n.functions.map(({id:o})=>o));return!t.has(e)||!t.has(a)?null:H(W(n,t),e,a)}function M(n,e){return{key:`function:${n.id}`,fn:n,depth:e}}function nn(n,e,a,t,o){let i=new Map([[a,M(e.get(a),0)]]),c=[a],l=!1;for(let f=0;f<c.length;f+=1){let T=c[f],$=i.get(T).depth+1;for(let S of n.get(T)??[])if(!(!e.has(S.to)||i.has(S.to))){if($>3||i.size>=22){l=!0;continue}i.set(S.to,M(e.get(S.to),$)),c.push(S.to)}}let s=new Set(o?.map(({id:f})=>f));t.selectedCallId!=null&&s.add(t.selectedCallId);let u=c.flatMap(f=>n.get(f)??[]),r=[...u.filter(f=>s.has(f.id)),...u.filter(f=>!s.has(f.id))],m=[],g=[];for(let f of r){let T=i.get(f.from);i.has(f.to)?m.push({call:f,source:T,target:i.get(f.to)}):f.to==null&&g.push({call:f,source:T})}let x=({call:f})=>s.has(f.id)?0:f.reasonCode==="dynamic"||f.reasonCode==="ambiguous"?/^[\p{ID_Start}_][\p{ID_Continue}]*$/u.test(f.label)?1:2:3;g.sort((f,T)=>x(f)-x(T));let v=g.slice(0,8).map(({call:f,source:T})=>({call:f,source:T,target:{key:`unresolved:${f.id}`,call:f,depth:Math.min(T.depth+1,3)}}));l||=g.length>8;let k=new Map;for(let f of m)f.source.depth+1===f.target.depth&&(k.has(f.target.key)||k.set(f.target.key,f));let A=new Set([...m.filter(({call:f})=>s.has(f.id)),...k.values(),...v,...m]);l||=A.size>48;let w=[...A].slice(0,48);return{vertices:[...i.values(),...w.filter(({call:f})=>f.to==null).map(({target:f})=>f)],edges:w,truncated:l}}function en(n,e,a){let t=[M(n.get(e),0)],o=a.slice(0,48).map((i,c)=>{let l=t[c],s=M(n.get(i.to),c+1);return t.push(s),{call:i,source:l,target:s}});return{vertices:t,edges:o,truncated:a.length>o.length}}function tn(n,e){let a=new Map;for(let s of n)a.has(s.depth)||a.set(s.depth,[]),a.get(s.depth).push(s);let t=Math.max(...a.keys()),o=Math.max(...Array.from(a.values(),({length:s})=>s)),i=t*232+166,c=i+82,l=Math.max(e,(o-1)*78+54+60);for(let[s,u]of a){let r=(c-i)/2+s*232,m=(l-(u.length-1)*78-54)/2;u.forEach((g,x)=>{g.x=r,g.y=m+x*78})}return{width:c,height:l}}function j(n,e,a,t,o){n.setAttribute("tabindex","0"),n.setAttribute("role","button"),n.setAttribute("aria-label",a),n.setAttribute("aria-pressed",t),n.dataset.graphControl=e,n.append(b("title",{},a)),n.addEventListener("click",o),n.addEventListener("keydown",i=>{i.key!=="Enter"&&i.key!==" "||(i.preventDefault(),i.repeat||o())})}function R(n,e){let a=0,t="";for(let o of n){if(a+=/[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff01-\uff60]/u.test(o)?2:1,a>e)return`${t}\u2026`;t+=o}return t}function on(n,e){return`${n.split("/").at(-1)}:${e}`}function an(n,e){let{x:a,y:t,fn:o,call:i}=n,c=o?.id===e.entryId,l=o?o.id===e.selectedFunctionId:i.id===e.selectedCallId,s=b("g",{class:["atlas-graph__vertex",c?"is-entry":"",o?"":"is-unresolved",l?"is-selected":""].filter(Boolean).join(" "),transform:`translate(${a} ${t})`});o?s.dataset.functionId=o.id:s.dataset.unresolvedCallId=i.id;let u=o?.qualname??i.label,r=o?.kind==="method"?u.split(".").slice(-2).join("."):o?.name??i.label,m=o?on(o.file,o.line):"\uD574\uC11D\uB418\uC9C0 \uC54A\uC740 \uD638\uCD9C",g=o?`${c?"\uC9C4\uC785\uC810 ":"\uD568\uC218 "}${u}, ${o.file} ${o.line}\uC904`:`\uD574\uC11D\uB418\uC9C0 \uC54A\uC740 \uD638\uCD9C ${i.label}, ${i.file} ${i.line}\uC904`;return j(s,n.key,g,l,()=>{o?e.onFunction?.(o.id):e.onCall?.(i.id)}),s.append(b("rect",{class:"atlas-graph__card",width:166,height:54,rx:8}),b("rect",{class:"atlas-graph__glyph-box",x:10,y:12,width:23,height:23,rx:5}),b("text",{class:"atlas-graph__glyph",x:21.5,y:28},o?c?"\u21A6":"\u0192":"?"),b("text",{class:"atlas-graph__name",x:41,y:23},R(r,16)),b("text",{class:"atlas-graph__location",x:41,y:39},R(m,19))),s}function sn(n,e,a){if(n===e){let r=n.x+166,m=n.y+27,g=r+36+Math.abs(a);return`M ${r} ${m-11-a} C ${g} ${m-29-a} ${g} ${m+30+a} ${r+3} ${m+13+a}`}let o=n.y+27+a,i=e.y+27+a;if(n.x===e.x){let r=n.x+166,m=r+33+Math.abs(a);return`M ${r} ${o} C ${m} ${o} ${m} ${i} ${r+3} ${i}`}let c=n.x<e.x,l=n.x+(c?166:0),s=e.x+(c?-3:169),u=(l+s)/2;return`M ${l} ${o} C ${u} ${o} ${u} ${i} ${s} ${i}`}function rn(n,e,a,t,o){let{call:i,source:c,target:l}=n,s=i.id===e.selectedCallId,u=a.has(i.id),r=i.to==null,m=b("g",{class:["atlas-graph__edge",s?"is-selected":"",u?"is-route":"",r?"is-unresolved":""].filter(Boolean).join(" ")});m.dataset.callId=i.id;let g=l.fn?.qualname??`${i.label} (\uD574\uC11D\uB418\uC9C0 \uC54A\uC74C)`,x=`${c.fn.qualname} \u2192 ${g}, ${i.file} ${i.line}\uC904`;j(m,`call:${i.id}`,x,s,()=>e.onCall?.(i.id));let v=sn(c,l,o),k=s||u?t.route:r?t.unresolved:t.normal;return m.append(b("path",{class:"atlas-graph__edge-line",d:v,"marker-end":`url(#${k})`}),b("path",{class:"atlas-graph__edge-hit",d:v})),m}function ln(n){let e=b("defs"),a=++Z,t={};for(let o of["normal","route","unresolved"]){let i=`atlas-${a}-arrow-${o}`,c=b("marker",{id:i,markerUnits:"userSpaceOnUse",viewBox:"0 0 9 10",refX:8.5,refY:5,markerWidth:8,markerHeight:9,orient:"auto"});c.append(b("path",{class:`atlas-graph__marker atlas-graph__marker--${o}`,d:"M 0 0 L 9 5 L 0 10 z"})),e.append(c),t[o]=i}return n.append(e),t}function cn(n){let e=new Map;for(let t of n){e.has(t.source)||e.set(t.source,new Map);let o=e.get(t.source);o.has(t.target)||o.set(t.target,[]),o.get(t.target).push(t)}let a=new Map;for(let t of e.values())for(let o of t.values()){let i=Math.min(12,32/Math.max(1,o.length-1));o.forEach((c,l)=>{a.set(c,(l-(o.length-1)/2)*i)})}return a}function z(n,e){let a=document.createElement("p");return a.className="atlas-graph__empty",a.textContent=e,n.replaceChildren(a),{visibleNodes:0,visibleCalls:0,truncated:!1}}function G(n,e,a={}){let t=new Map(e.functions.map(h=>[h.id,h])),o=a.entryId??e.entries[0]?.id??e.functions[0]?.id,i=a.mode??"overview",c=n.contains(document.activeElement)?document.activeElement.dataset.graphControl:void 0,l=n.dataset.graphEntry===o&&n.dataset.graphMode===i,s=[n.scrollLeft,n.scrollTop];if(n.classList.add("atlas-graph"),n.dataset.graphEntry=o??"",n.dataset.graphMode=i,!t.has(o))return z(n,"\uC9C0\uB3C4\uC5D0 \uD45C\uC2DC\uD560 \uD568\uC218\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.");let u=W(e,t),r=a.selectedFunctionId??o,m=H(u,o,r);if(i==="path"&&m==null)return z(n,"\uC774 \uC9C4\uC785\uC810\uC5D0\uC11C \uC120\uD0DD\uD55C \uD568\uC218\uAE4C\uC9C0 \uD655\uC778\uB41C \uD638\uCD9C \uACBD\uB85C\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.");let g=i==="path"?en(t,o,m):nn(u,t,o,a,m),{width:x,height:v}=tn(g.vertices,n.clientHeight),k=b("svg",{class:"atlas-graph__canvas",width:x,height:v,role:"group","aria-label":i==="path"?"\uC120\uD0DD\uD55C \uD568\uC218\uAE4C\uC9C0\uC758 \uD638\uCD9C \uACBD\uB85C":"\uC9C4\uC785\uC810\uC5D0\uC11C \uC2DC\uC791\uD558\uB294 \uD638\uCD9C \uADF8\uB798\uD504"}),A=ln(k),w=new Set(m?.map(({id:h})=>h)),f=cn(g.edges),T=({call:h})=>h.id===a.selectedCallId||w.has(h.id),$=[...g.edges.filter(h=>!T(h)),...g.edges.filter(T)];for(let h of $)k.append(rn(h,a,w,A,f.get(h)));for(let h of g.vertices)k.append(an(h,{...a,entryId:o}));return n.replaceChildren(k),[...k.querySelectorAll("[data-graph-control]")].find(h=>h.dataset.graphControl===c)?.focus({preventScroll:!0}),l?[n.scrollLeft,n.scrollTop]=s:(n.scrollLeft=0,n.scrollTop=Math.max(0,(v-n.clientHeight)/2)),{visibleNodes:g.vertices.length,visibleCalls:g.edges.length,truncated:g.truncated}}var B=n=>document.getElementById(n),_=Object.fromEntries(["open-example","folder","status","empty","workspace","project-kind","project-title","project-source","stats","guides","entry","search","result-count","results","overview","path","route","graph","graph-caption","evidence-heading","details"].map(n=>[n,B(n)])),_n={function:"\uD568\uC218",method:"\uBA54\uC11C\uB4DC",module:"\uBAA8\uB4C8"},dn=new Set([".git",".venv","venv",".tox",".nox",".mypy_cache",".pytest_cache","__pycache__","node_modules","site-packages","build","dist"]),fn=800,mn=12*1024*1024,pn=768*1024,d=null,y=null,I,E=0;function p(n,e={},...a){let t=document.createElement(n);return Object.assign(t,e),t.append(...a),t}function D(n,e,a=""){return p("a",{className:a,href:e,target:"_blank",rel:"noopener noreferrer"},n)}function P(n="",e=!1){_.status.textContent=n,_.status.classList.toggle("error",e)}function X(n){return clearTimeout(I),y?.terminate(),y=null,_.workspace.setAttribute("aria-busy","true"),P(n),++E}function N(n,e){n===E&&(_.workspace.removeAttribute("aria-busy"),P(e,!0))}function V(n,e,a){if(n===E)try{let t=new Worker(new URL("./analysis-worker.js",import.meta.url));y=t,I=setTimeout(()=>{y===t&&(t.terminate(),y=null,N(n,"\uBD84\uC11D \uC81C\uD55C \uC2DC\uAC04(15\uCD08)\uC744 \uB118\uC5C8\uC2B5\uB2C8\uB2E4. \uB354 \uC791\uC740 \uD558\uC704 \uD3F4\uB354\uB97C \uC120\uD0DD\uD574 \uC8FC\uC138\uC694."))},15e3),t.onmessage=({data:o})=>{if(o.token===E)if(clearTimeout(I),t.terminate(),y=null,o.error)N(n,o.error);else if(!o.graph.functions.some(i=>i.kind!=="module")&&o.graph.calls.length===0)N(n,"\uD45C\uC2DC\uD560 \uD568\uC218\uB098 \uD638\uCD9C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4. Python \uC18C\uC2A4\uC5D0 \uD568\uC218 \uC815\uC758 \uB610\uB294 \uD638\uCD9C\uC774 \uC788\uB294\uC9C0 \uD655\uC778\uD558\uC138\uC694.");else try{gn(a,o.graph)}catch{N(n,"\uC9C0\uB3C4 \uD654\uBA74\uC744 \uB9CC\uB4E4\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uB2E4\uB978 Python \uD3F4\uB354\uB97C \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.")}},t.onerror=()=>{y===t&&(clearTimeout(I),t.terminate(),y===t&&(y=null),N(n,"\uBD84\uC11D \uC791\uC5C5\uC744 \uC2DC\uC791\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uC774 \uB370\uBAA8\uB97C \uC815\uC801 HTTP \uC11C\uBC84\uC5D0\uC11C \uC5F4\uC5B4 \uC8FC\uC138\uC694."))},t.postMessage({token:n,files:e})}catch{clearTimeout(I),y?.terminate(),y=null,N(n,"\uC774 \uBE0C\uB77C\uC6B0\uC800\uC5D0\uC11C \uBD84\uC11D \uC791\uC5C5\uC744 \uC2DC\uC791\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.")}}_["open-example"].addEventListener("click",()=>{let n=X("\uACF5\uAC1C \uC608\uC81C\uC758 \uD638\uCD9C \uAD00\uACC4\uB97C \uC77D\uB294 \uC911\uC785\uB2C8\uB2E4\u2026");V(n,F.files,{title:F.title,example:F})});_.folder.addEventListener("change",async()=>{let n=_.folder.files;if(!n?.length)return;let e=X("\uC120\uD0DD\uD55C \uD3F4\uB354\uC758 Python \uC18C\uC2A4\uB97C \uC77D\uB294 \uC911\uC785\uB2C8\uB2E4\u2026"),a=n[0].webkitRelativePath.split("/")[0]||"\uB0B4 Python \uD504\uB85C\uC81D\uD2B8",t=[],o=0;try{if(n.length>5e4)return N(e,"\uD3F4\uB354\uC5D0 \uD30C\uC77C\uC774 \uB108\uBB34 \uB9CE\uC2B5\uB2C8\uB2E4. \uC18C\uC2A4\uAC00 \uB4E4\uC5B4 \uC788\uB294 \uD558\uC704 \uD3F4\uB354\uB97C \uC120\uD0DD\uD574 \uC8FC\uC138\uC694.");for(let i of n){if(!i.name.endsWith(".py"))continue;let c=i.webkitRelativePath,l=c.split("/").slice(1);if(!(c.length>1024||!l.length||l.some(s=>!s||s==="."||s===".."||/[\\\u0000-\u001f]/.test(s))||l.slice(0,-1).some(s=>dn.has(s)))){if(o+=i.size,t.length>=fn||i.size>pn||o>mn)return N(e,"\uBD84\uC11D \uD55C\uB3C4\uB294 Python \uD30C\uC77C 800\uAC1C, \uD30C\uC77C\uB2F9 768 KiB, \uC804\uCCB4 12 MiB\uC785\uB2C8\uB2E4. \uC18C\uC2A4\uAC00 \uB4E4\uC5B4 \uC788\uB294 \uD558\uC704 \uD3F4\uB354\uB97C \uC120\uD0DD\uD574 \uC8FC\uC138\uC694.");t.push([l.join("/"),i])}}}finally{_.folder.value=""}if(!t.length)return N(e,"\uC120\uD0DD\uD55C \uD3F4\uB354\uC5D0\uC11C \uBD84\uC11D\uD560 .py \uD30C\uC77C\uC744 \uCC3E\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.");try{let i=[];for(let[c,l]of t){if(e!==E)return;let s=await l.arrayBuffer(),u=/^\s*#.*?coding[:=]\s*([-\w.]+)/m.exec(new TextDecoder().decode(s.slice(0,256)).split(/\r?\n/,2).join(`
`))?.[1],r=new TextDecoder;if(u&&!/^utf[-_]?8(?:[-_]sig)?$/i.test(u)){let m=/^(latin[-_]?1|iso[-_]?8859[-_]?1)$/i.test(u)?"iso-8859-1":u.replaceAll("_","-");try{r=new TextDecoder(m)}catch{}}i.push([c,r.decode(s)])}V(e,Object.fromEntries(i),{title:a})}catch{N(e,"\uC120\uD0DD\uD55C \uD30C\uC77C\uC744 \uC77D\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uD3F4\uB354\uC5D0 \uC811\uADFC\uD560 \uC218 \uC788\uB294\uC9C0 \uD655\uC778\uD574 \uC8FC\uC138\uC694.")}});function un(n,e){let a=d.project.example;if(!a)return null;let t=[a.sourceRoot,n].filter(Boolean).join("/").split("/").filter(Boolean).map(encodeURIComponent).join("/");return`${a.repository}/blob/${a.commit}/${t}#L${e}`}function gn(n,e){let a=new Map(e.functions.map(r=>[r.id,r])),t=(n.example?.paths||[]).map(r=>({label:r.label,nodes:r.nodes.map(m=>e.functions.find(g=>g.qualname===m)?.id)})).filter(r=>r.nodes.every(Boolean)),o=t[0]?.nodes[0]||e.entries[0]?.id||e.functions[0]?.id,i=e.entries.slice();t.length&&!i.some(r=>r.id===o)&&i.unshift({id:o,reason:"\uACF5\uAC1C \uC608\uC81C CLI \uC9C4\uC785\uC810"});let c=new Map,l=new Map,s=0;for(let r of e.calls)c.has(r.from)||c.set(r.from,[]),c.get(r.from).push(r),r.to?(l.has(r.to)||l.set(r.to,[]),l.get(r.to).push(r)):s++;if(d={project:n,graph:e,lookup:a,byFrom:c,byTo:l,entries:i,guides:t,entryId:o,selectedFunctionId:o,selectedCallId:null,mode:"overview"},_.empty.hidden=!0,_.workspace.hidden=!1,_.workspace.removeAttribute("aria-busy"),_["project-kind"].textContent=n.example?"01 / \uACF5\uAC1C \uC608\uC81C":"02 / \uC774 \uD0ED\uC758 \uB85C\uCEEC \uD504\uB85C\uC81D\uD2B8",_["project-title"].textContent=n.title,_["project-source"].replaceChildren(),n.example){let r=n.example;_["project-source"].append(D("GitHub \uC6D0\uBCF8",r.repository),D(r.commit.slice(0,12),`${r.repository}/commit/${r.commit}`),D(`${r.license} \uB77C\uC774\uC120\uC2A4`,"./example/LICENSE.txt"),"\uD3EC\uD568 \uBC94\uC704: Python \uD328\uD0A4\uC9C0 \uC18C\uC2A4")}else _["project-source"].textContent="\uD604\uC7AC \uD0ED\uC5D0\uC11C\uB9CC \uBCFC \uC218 \uC788\uC2B5\uB2C8\uB2E4. \uC0C8\uB85C\uACE0\uCE68\uD558\uBA74 \uC120\uD0DD\uD55C \uD3F4\uB354\uC640 \uC9C0\uB3C4\uAC00 \uCD08\uAE30\uD654\uB429\uB2C8\uB2E4.";_.stats.replaceChildren(...[[Object.keys(e.files).length,"\uD30C\uC77C"],[e.functions.filter(r=>r.kind!=="module").length,"\uD568\uC218\xB7\uBA54\uC11C\uB4DC"],[e.calls.length-s,"\uD655\uC778\uB41C \uD638\uCD9C"],[s,"\uBBF8\uD574\uACB0 \uD638\uCD9C"]].map(([r,m])=>p("span",{},p("strong",{},r.toLocaleString("ko"))," "+m))),_.guides.hidden=!t.length,_.guides.replaceChildren(p("strong",{},"\uC608\uC81C \uACBD\uB85C"));for(let r of t){let m=p("button",{type:"button"},r.label);m.addEventListener("click",()=>{d.entryId=r.nodes[0],_.entry.value=d.entryId,C(r.nodes.at(-1),"path")}),_.guides.append(m)}hn(),_.search.value="",O();let u=e.diagnostics||[];P(u.length?`\uAD6C\uBB38\uC744 \uC77D\uC9C0 \uBABB\uD55C \uC704\uCE58 ${u.length}\uACF3\uC774 \uC788\uC2B5\uB2C8\uB2E4. \uCCAB \uC704\uCE58: ${u[0].file}:${u[0].line}. \uC77D\uC744 \uC218 \uC788\uB294 \uBD80\uBD84\uC73C\uB85C \uC9C0\uB3C4\uB97C \uB9CC\uB4E4\uC5C8\uC2B5\uB2C8\uB2E4.`:""),_["project-title"].focus()}function hn(){let n=p("optgroup",{label:"\uC790\uB3D9\uC73C\uB85C \uCC3E\uC740 \uC9C4\uC785\uC810"}),e=p("optgroup",{label:"\uC9C1\uC811 \uC120\uD0DD"}),a=new Set;for(let{id:t,reason:o}of d.entries){let i=d.lookup.get(t);!i||a.has(t)||(n.append(p("option",{value:t},`${i.qualname} \xB7 ${o}`)),a.add(t))}for(let t of d.graph.functions)a.has(t.id)||e.append(p("option",{value:t.id},`${t.qualname} \xB7 ${t.file}:${t.line}`));_.entry.replaceChildren(...[n,e].filter(t=>t.children.length)),_.entry.value=d.entryId}function K(){let n=_.search.value.trim().toLowerCase(),e=d.graph.functions.filter(t=>(t.kind!=="module"||n)&&(!n||t.qualname.toLowerCase().includes(n)||t.file.toLowerCase().includes(n))),a=180;_["result-count"].textContent=`${e.length}\uAC1C${e.length>a?` \xB7 \uCC98\uC74C ${a}\uAC1C \uD45C\uC2DC`:""}`,_.results.replaceChildren(...e.slice(0,a).map(t=>{let o=p("button",{type:"button",className:"result",title:t.qualname},p("b",{},t.name),p("small",{},`${t.file}:${t.line}`));return o.dataset.resultId=t.id,t.id===d.selectedFunctionId&&!d.selectedCallId&&o.setAttribute("aria-current","true"),o.addEventListener("click",()=>{C(t.id,"path"),Array.from(_.results.children).find(i=>i.dataset.resultId===t.id)?.focus({preventScroll:!0})}),o})),e.length||_.results.append(p("p",{className:"muted"},"\uC77C\uCE58\uD558\uB294 \uD568\uC218\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4."))}function L(n,e,a=0){let t=p("pre",{className:"code"}),o=d.graph.files[e.file]?.split(/\r\n|\n|\r/),i=Math.max(1,e.line-a),c=Math.max(e.line,e.endLine||e.line),l=Math.min(o?.length??1/0,c+a,i+47),s=o?o.slice(i-1,l):(e.code||"").split(`
`).slice(0,48),u=p("code");s.forEach((g,x)=>{let v=i+x,k=p("span",{className:"line-number"},String(v));k.setAttribute("aria-hidden","true"),u.append(p("span",{className:`code-line${v===e.line?" marked":""}`},k,g||" "))}),t.append(u);let r=p("details",{className:"snippet",open:!0},p("summary",{},n),p("p",{className:"snippet-location"},`${e.file}:${e.line}${c!==e.line?`\u2013${c}`:""}`),t);c>l&&r.append(p("p",{className:"muted"},"\uBBF8\uB9AC\uBCF4\uAE30\uB294 \uC55E\uBD80\uBD84 48\uC904\uAE4C\uC9C0 \uD45C\uC2DC\uD569\uB2C8\uB2E4."));let m=un(e.file,e.line);return m&&r.append(D("\uC774 \uC904\uC758 GitHub \uC6D0\uBB38 \u2197",m,"permalink")),r}function kn(n,e){return d.lookup.get(e?n.to:n.from)?.qualname||`${n.label} \xB7 \uBBF8\uD574\uACB0`}function q(n,e,a){if(!e.length)return null;function t(c){return p("div",{className:"edge-list"},...c.map(l=>{let s=p("button",{type:"button",className:`edge-item${l.to?"":" unresolved"}`},p("b",{},kn(l,a)),p("small",{},`${l.file}:${l.line}`));return s.addEventListener("click",()=>Y(l.id,!0)),s}))}let o=p("div",{},p("h4",{className:"detail-label"},`${n} \xB7 ${e.length}`),t(e.slice(0,18)));if(e.length>18){let u=function(){s.remove(),c.append(t(e.slice(l,l+100))),l+=100,l<e.length&&c.append(s)};var i=u;let c=p("details",{className:"snippet"},p("summary",{},`\uB098\uBA38\uC9C0 ${e.length-18}\uAC1C \uBCF4\uAE30`)),l=18,s=p("button",{type:"button",className:"backlink"},"\uB2E4\uC74C \uD638\uCD9C \uBCF4\uAE30");s.addEventListener("click",u),c.addEventListener("toggle",()=>{c.open&&l===18&&u()}),o.append(c)}return o}function bn(){let n=d.lookup.get(d.selectedFunctionId),e=d.selectedCallId&&d.graph.calls.find(a=>a.id===d.selectedCallId);if(e){let a=d.lookup.get(e.from),t=d.lookup.get(e.to);if(_.details.replaceChildren(p("h4",{className:"detail-title"},`${a?.name||"?"} \u2192 ${t?.name||e.label}`),p("p",{className:e.to?"detail-meta":"warning"},e.to?"\uD655\uC778\uB41C \uD638\uCD9C":`\uD574\uC11D\uB418\uC9C0 \uC54A\uC740 \uD638\uCD9C \xB7 ${e.reason||"\uB300\uC0C1\uC744 \uC815\uC801\uC73C\uB85C \uD655\uC815\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4."}`),L("\uD638\uCD9C \uC704\uCE58",e,2)),t&&_.details.append(L("\uD638\uCD9C \uB300\uC0C1\uC758 \uC815\uC758",t)),a){let o=p("button",{className:"backlink",type:"button"},`${a.name} \uD568\uC218\uC758 \uADFC\uAC70 \uBCF4\uAE30`);o.addEventListener("click",()=>{C(a.id,d.mode),_["evidence-heading"].focus()}),_.details.append(o)}}else n?_.details.replaceChildren(p("h4",{className:"detail-title"},n.qualname),p("p",{className:"detail-meta"},_n[n.kind]||"\uD568\uC218"),L(n.kind==="module"?"\uBAA8\uB4C8 \uC2DC\uC791 \uC704\uCE58":"\uC815\uC758 \uC704\uCE58",n),...[q("\uD638\uCD9C\uD558\uB294 \uACF3",d.byFrom.get(n.id)||[],!0),q("\uC774 \uD568\uC218\uB97C \uD638\uCD9C\uD55C \uACF3",d.byTo.get(n.id)||[],!1)].filter(Boolean)):_.details.replaceChildren(p("p",{className:"muted"},"\uD568\uC218 \uB610\uB294 \uC5F0\uACB0\uC120\uC744 \uC120\uD0DD\uD574 \uC8FC\uC138\uC694."));_.details.scrollTop=0}function C(n,e){d.selectedFunctionId=n,d.selectedCallId=null,d.mode=e,O()}function Y(n,e=!1){d.selectedCallId=n,O(),e&&_["evidence-heading"].focus()}function Tn(){_.overview.setAttribute("aria-pressed",String(d.mode==="overview")),_.path.setAttribute("aria-pressed",String(d.mode==="path"));let n=d.lookup.get(d.entryId),e=d.lookup.get(d.selectedFunctionId),a=d.mode==="path"&&n&&e?U(d.graph,n.id,e.id):null;_.route.textContent=d.mode==="path"&&n&&e?a?[n.name,...a.map(o=>d.lookup.get(o.to)?.name)].join(" \u2192 "):`${n.name} \u2192 ${e.name}: \uD655\uC778\uB41C \uACBD\uB85C \uC5C6\uC74C`:n?`\uC9C4\uC785\uC810: ${n.qualname}`:"";let t=G(_.graph,d.graph,{entryId:d.entryId,selectedFunctionId:d.selectedFunctionId,selectedCallId:d.selectedCallId,mode:d.mode,onFunction(o){C(o,d.mode),matchMedia("(max-width: 1120px)").matches&&_["evidence-heading"].focus()},onCall(o){Y(o,matchMedia("(max-width: 1120px)").matches)}});_["graph-caption"].textContent=t?`\uB178\uB4DC ${t.visibleNodes} \xB7 \uC5F0\uACB0 ${t.visibleCalls}${t.truncated?" \xB7 \uC77C\uBD80\uB9CC \uD45C\uC2DC \uC911. \uD568\uC218 \uAC80\uC0C9\uC73C\uB85C \uB354 \uCC3E\uC544\uBCF4\uC138\uC694.":""} \xB7 \uC9C0\uB3C4\uAC00 \uB113\uC73C\uBA74 \uAC00\uB85C\uB85C \uC2A4\uD06C\uB864\uD558\uC138\uC694.`:""}function O(){K(),Tn(),bn()}_.entry.addEventListener("change",()=>{d.entryId=_.entry.value,C(d.entryId,"overview")});_.search.addEventListener("input",K);_.overview.addEventListener("click",()=>{d.mode="overview",d.selectedCallId=null,O()});_.path.addEventListener("click",()=>{d.mode="path",d.selectedCallId=null,O()});"webkitdirectory"in _.folder||(_.folder.disabled=!0,_.folder.parentElement.setAttribute("aria-disabled","true"),B("privacy-note").textContent="\uC774 \uBE0C\uB77C\uC6B0\uC800\uB294 \uD3F4\uB354 \uC120\uD0DD\uC744 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uACF5\uAC1C \uC608\uC81C\uB294 \uC5F4 \uC218 \uC788\uC2B5\uB2C8\uB2E4.");
