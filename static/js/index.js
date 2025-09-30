function toggleAllCheckboxes() {
    const selectAll = document.getElementById('selectAll');
    const checkboxes = document.querySelectorAll('.todo-checkbox');

    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAll.checked;
    });
}

/* 完了したタスクをまとめて登録 */
function successSelected() {
    const checkedBoxes = document.querySelectorAll('.todo-checkbox:checked');

    if (checkedBoxes.length === 0) {
        alert('完了する項目を選択してください。');
        return;
    }

    const selectedIds = []
    const selectedTasks = Array.from(checkedBoxes).map(cb => {
        //IDを収集
        selectedIds.push(cb.value);

        const todoItem = cb.closest('.todo-item');
        const content = todoItem.querySelector('.todo-content').textContent;
        return content.length > 20 ? content.substring(0, 20) + '...' : content;
    });

    let confirmMessage = `以下の${checkedBoxes.length}個のタスクを完了しますか？\n\n`;
    selectedTasks.forEach((task, index) => {
        confirmMessage += `${index + 1}. ${task}\n`;
    });

    if (!confirm(confirmMessage)) {
        return;
    }
    // 2. FormDataを作成し、チェックボックスの情報を手動でセット
    const formData = new FormData();

    const csrfToken = getCsrfToken();
    if (!csrfToken) {
        alert('CSRFトークンが取得できませんでした');
        return false;
    }

    selectedIds.forEach(id => {
        // Flaskの request.form.getlist('selected_todos') が受け取れるようにする
        formData.append('selected_todos', id);
    });
    // 3. Fetch APIでサーバーに非同期送信
    fetch(SUCCESS_SELECTED_URL, {
        method: 'POST',
        body: formData,
        headers: {
            'X-CSRFToken': getCsrfToken()
        },
        credentials: 'same-origin'
    })
        .then(response => {
            if (response.ok) {
                // 成功したらページをリロードして、Flaskのフラッシュメッセージを再表示させる
                window.location.href='/complete';
            } else {
                alert('完了中にエラーが発生しました。');
            }
        })
        .catch(error => {
            console.error('通信エラー:', error);
            alert('ネットワーク接続を確認してください。' + error.message);
        });
}

// CSRFトークンを取得する関数
function getCsrfToken() {
    const token = document.querySelector('meta[name="csrf-token"]');
    if (!token) {
        console.error('CSRFトークンが見つかりません');
        return null
    }
    const content = token.content || token.getAttribute('content');
    console.log('取得したCSRFトークン:', content);
    return content;
}

// 個別登録の確認処理
function confirmIndividualComplete(event, taskContent, url) {
    // フォームのデフォルト動作を防止
    event.preventDefault();
    console.log('完了ボタンが押されました');

    const shortContent = taskContent.length > 30 ? taskContent.substring(0, 30) + '...' : taskContent;
    const message = `以下のタスクを完了しますか？\n\n${shortContent}`;

    if (!confirm(message)) {
        // キャンセルされたら何もしない
        return false;
    }

    const csrfToken = getCsrfToken();
    if (!csrfToken) {
        alert('CSRFトークンが取得できませんでした');
        return false;
    }

    fetch(url, {
        method: 'POST',
        headers: {
            'X-CSRFToken': getCsrfToken()
        },
        credentials: 'same-origin'
    })
    .then(response => {
        // サーバー側が200 OKを出したら
        if (response.ok) {
            // 成功メッセージは無視し、ページをリロードして最新状態を表示
            window.location.href='/complete';
        } else {
            // エラーの場合はJSON応答をパースしてアラート
            response.json().then(data => {
                alert('削除エラー: ' + (data.error || '不明なエラー'));
            }).catch(() => {
                alert('完了エラー: ステータス ' + response.status);
            });
        }
    })
    .catch(error => {
        console.error('通信エラー:', error);
        alert('ネットワークエラーが発生しました' + error.message)
    });

}

/* タスクをまとめて削除する */
function deleteSelected() {
    const checkedBoxes = document.querySelectorAll('.todo-checkbox:checked');

    if (checkedBoxes.length === 0) {
        alert('削除する項目を選択してください。');
        return;
    }

    // より詳細な確認メッセージ
    const selectedIds = [];
    const selectedTasks = Array.from(checkedBoxes).map(cb => {
        //IDを収集
        selectedIds.push(cb.value);

        const todoItem = cb.closest('.todo-item');
        const content = todoItem.querySelector('.todo-content').textContent;
        return content.length > 20 ? content.substring(0, 20) + '...' : content;
    });

    let confirmMessage = `以下の${checkedBoxes.length}個のタスクを削除しますか？\n\n`;
    selectedTasks.forEach((task, index) => {
        confirmMessage += `${index + 1}. ${task}\n`;
    });

    if (!confirm(confirmMessage)) {
        return;
    }
    // 2. FormDataを作成し、チェックボックスの情報を手動でセット
    const formData = new FormData();

    const csrfToken = getCsrfToken();
    if (!csrfToken) {
        alert('CSRFトークンが取得できませんでした');
        return false;
    }

    selectedIds.forEach(id => {
        // Flaskの request.form.getlist('selected_todos') が受け取れるようにする
        formData.append('selected_todos', id);
    });
    // 3. Fetch APIでサーバーに非同期送信
    fetch(DELETE_SELECTED_URL, {
        method: 'POST',
        body: formData,
        headers: {
            'X-CSRFToken': getCsrfToken()
        },
        credentials: 'same-origin'
    })
    .then(response => {
        if (response.ok) {
            // 成功したらページをリロードして、Flaskのフラッシュメッセージを再表示させる
            window.location.reload();
        } else {
            alert('削除中にエラーが発生しました。');
        }
    })
    .catch(error => {
        console.error('通信エラー:', error);
        alert('ネットワーク接続を確認してください。');
    });
}

// 個別削除の確認処理
function confirmIndividualDelete(event, taskContent, url) {
    // フォームのデフォルト動作を防止
    event.preventDefault();
    console.log('完了ボタンが押されました');
    console.log('タスク内容:', taskContent);
    console.log('URL:', url);

    const shortContent = taskContent.length > 30 ? taskContent.substring(0, 30) + '...' : taskContent;
    const message = `以下のタスクを削除しますか？\n\n${shortContent}`;

    if (!confirm(message)) {
        // キャンセルされたら何もしない
        return false;
    }

    const csrfToken = getCsrfToken();
    if (!csrfToken) {
        alert('CSRFトークンが取得できませんでした');
        return false;
    }

    fetch(url, {
        method: 'POST',
        headers: {
            'X-CSRFToken': getCsrfToken()
        },
        credentials: 'same-origin'
    })
        .then(response => {
            // サーバー側が200 OKを出したら
            if (response.ok) {
                // 成功メッセージは無視し、ページをリロードして最新状態を表示
                window.location.reload();
            } else {
                // エラーの場合はJSON応答をパースしてアラート
                response.json().then(data => {
                    alert('削除エラー: ' + (data.error || '不明なエラー'));
                });
            }
        })
        .catch(error => {
            console.error('通信エラー:', error);
            alert('ネットワークエラーが発生しました')
        });

}

// チェックボックスの状態に応じて全選択チェックボックスを更新
document.addEventListener('change', function (e) {
    if (e.target.classList.contains('todo-checkbox')) {
        const allCheckboxes = document.querySelectorAll('.todo-checkbox');
        const checkedCheckboxes = document.querySelectorAll('.todo-checkbox:checked');
        const selectAll = document.getElementById('selectAll');

        if (checkedCheckboxes.length === 0) {
            selectAll.indeterminate = false;
            selectAll.checked = false;
        } else if (checkedCheckboxes.length === allCheckboxes.length) {
            selectAll.indeterminate = false;
            selectAll.checked = true;
        } else {
            selectAll.indeterminate = true;
        }
    }
});

// ページ読み込み時の初期化
document.addEventListener('DOMContentLoaded', function () {
    // 一括削除ボタンの表示/非表示を制御
    const toggleBulkDeleteButton = () => {
        const checkedBoxes = document.querySelectorAll('.todo-checkbox:checked');
        const bulkDeleteBtn = document.querySelector('.bulk-delete-btn');

        if (bulkDeleteBtn) {
            if (checkedBoxes.length > 0) {
                bulkDeleteBtn.style.opacity = '1';
                bulkDeleteBtn.disabled = false;
                bulkDeleteBtn.textContent = `選択した${checkedBoxes.length}個を削除`;
            } else {
                bulkDeleteBtn.style.opacity = '0.5';
                bulkDeleteBtn.disabled = true;
                bulkDeleteBtn.textContent = '選択した項目を削除';
            }
        }
    };

    // チェックボックスの変更を監視
    document.addEventListener('change', function (e) {
        if (e.target.classList.contains('todo-checkbox') || e.target.id === 'selectAll') {
            toggleBulkDeleteButton();
        }
    });

    // 初期状態の設定
    toggleBulkDeleteButton();
});