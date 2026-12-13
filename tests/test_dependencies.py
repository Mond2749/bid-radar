from unittest.mock import Mock

import pytest

from sqlalchemy.orm import Session

import backend.core.dependencies as dependencies


@pytest.fixture
def mocked_session(monkeypatch):

    session = Mock(spec=Session)

    session_factory = Mock(
        return_value=session
    )

    monkeypatch.setattr(
        dependencies,
        "SessionLocal",
        session_factory,
    )

    return session, session_factory


# ==================================================
# 1. DB 세션 생성
# ==================================================


def test_get_db_creates_and_yields_session(
    mocked_session,
):

    session, session_factory = mocked_session

    generator = dependencies.get_db()

    try:
        result = next(generator)

        assert result is session

        session_factory.assert_called_once_with()

        session.close.assert_not_called()

    finally:
        generator.close()

    session.close.assert_called_once_with()


# ==================================================
# 2. 정상 요청 종료
# ==================================================


def test_get_db_closes_after_normal_completion(
    mocked_session,
):

    session, _ = mocked_session

    generator = dependencies.get_db()

    assert next(generator) is session

    with pytest.raises(StopIteration):
        next(generator)

    session.close.assert_called_once_with()


# ==================================================
# 3. 예외 발생 시 세션 종료
# ==================================================


def test_get_db_closes_after_exception(
    mocked_session,
):

    session, _ = mocked_session

    generator = dependencies.get_db()

    assert next(generator) is session

    with pytest.raises(
        RuntimeError,
        match="Simulated API failure",
    ):

        generator.throw(
            RuntimeError(
                "Simulated API failure"
            )
        )

    session.close.assert_called_once_with()


# ==================================================
# 4. Generator 강제 종료
# ==================================================


def test_get_db_closes_when_generator_closed(
    mocked_session,
):

    session, _ = mocked_session

    generator = dependencies.get_db()

    next(generator)

    generator.close()
    generator.close()

    session.close.assert_called_once_with()


# ==================================================
# 5. 요청별 독립적인 세션 생성
# ==================================================


def test_get_db_creates_independent_sessions(
    monkeypatch,
):

    first_session = Mock(spec=Session)
    second_session = Mock(spec=Session)

    session_factory = Mock(
        side_effect=[
            first_session,
            second_session,
        ]
    )

    monkeypatch.setattr(
        dependencies,
        "SessionLocal",
        session_factory,
    )

    first_generator = dependencies.get_db()
    second_generator = dependencies.get_db()

    try:
        first = next(first_generator)
        second = next(second_generator)

        assert first is first_session
        assert second is second_session

        assert first is not second

        assert session_factory.call_count == 2

    finally:
        first_generator.close()
        second_generator.close()

    first_session.close.assert_called_once_with()
    second_session.close.assert_called_once_with()