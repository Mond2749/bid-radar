
from database.repository import sanitize_raw


def test_sanitize_raw():
    raw = {
        "bidNtceNo": "TEST001",
        "bidNtceNm": "테스트 공고",
        "ntceInsttOfclNm": "TEST_USER",
        "ntceInsttOfclTelNo": "TEST_PHONE",
        "ntceInsttOfclEmailAdrs": "test@example.com",
        "dminsttOfclEmailAdrs": "test@example.com",
        "exctvNm": "TEST_USER",
    }

    result = sanitize_raw(raw)

    assert "ntceInsttOfclNm" not in result
    assert "ntceInsttOfclTelNo" not in result
    assert "ntceInsttOfclEmailAdrs" not in result
    assert "dminsttOfclEmailAdrs" not in result
    assert "exctvNm" not in result

    assert result["bidNtceNo"] == "TEST001"
    assert result["bidNtceNm"] == "테스트 공고"


def test_original_data_not_modified():
    raw = {
        "bidNtceNo": "TEST001",
        "ntceInsttOfclNm": "TEST_USER",
    }

    sanitize_raw(raw)

    assert "ntceInsttOfclNm" in raw