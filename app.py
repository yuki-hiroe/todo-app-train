from flask import Flask, render_template, request, redirect, url_for, flash
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from datetime import datetime

app = Flask(__name__)
app.secret_key = "my_secret_key"

# SQLAlchemyの設定
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///site.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
db = SQLAlchemy(app)
migrate = Migrate(app, db)


# --------------------------
# データベースモデル
# --------------------------
class Todo(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.String(200), nullable=False)
    date_created = db.Column(db.DateTime, default=datetime.now(), nullable=False)

    def __repr__(self):
        return f"{self.content}"  # ✅ 修正


# --------------------------
# データベースの初期化
# --------------------------
with app.app_context():
    db.create_all()
    print("テーブルを作成しました。")


# --------------------------
# ルーティング
# --------------------------
@app.route("/", methods=["GET", "POST"])
def index():
    if request.method == "POST":
        task_content = request.form['content']
        new_task = Todo(content=task_content)

        try:
            db.session.add(new_task)
            db.session.commit()
            flash('タスクを追加しました。', 'success')  # ✅ フラッシュメッセージ追加
            return redirect(url_for("index"))
        except Exception as e:
            db.session.rollback()  # ✅ ロールバック追加
            flash('タスクの追加でエラーが発生しました。', 'error')
            print(f"追加エラー: {e}")
            return redirect(url_for("index"))
    else:
        todos = Todo.query.order_by(Todo.date_created).all()
        return render_template("index.html", todos=todos)


@app.route('/delete/<int:id>', methods=['POST'])
def delete(id):
    """個別のTODOアイテムを削除"""
    try:
        todo = Todo.query.get_or_404(id)
        print(f"削除対象: ID={id}, Content={todo.content}")  # ✅ デバッグログ

        db.session.delete(todo)
        db.session.commit()

        flash('タスクを削除しました。', 'success')
        print(f"削除完了: ID={id}")  # ✅ デバッグログ

    except Exception as e:
        db.session.rollback()  # ✅ ロールバック追加
        flash('削除中にエラーが発生しました。', 'error')
        print(f"削除エラー: {e}")

    return redirect(url_for('index'))


@app.route('/delete-selected', methods=['POST'])
def delete_selected():
    """選択されたTODOアイテムを一括削除"""
    selected_todos = request.form.getlist('selected_todos')
    print(f"選択されたTodo IDs: {selected_todos}")  # ✅ デバッグログ

    if not selected_todos:
        flash('削除する項目が選択されていません。', 'warning')
        return redirect(url_for('index'))

    try:
        # IDを整数に変換
        todo_ids = [int(todo_id) for todo_id in selected_todos]

        # 削除対象のTodoを取得（デバッグ用）
        todos_to_delete = Todo.query.filter(Todo.id.in_(todo_ids)).all()
        print(f"削除対象のTodos: {[f'ID={todo.id}, Content={todo.content}' for todo in todos_to_delete]}")

        # 削除実行
        deleted_count = Todo.query.filter(Todo.id.in_(todo_ids)).delete(synchronize_session=False)
        db.session.commit()

        flash(f'{deleted_count}個のタスクを削除しました。', 'success')
        print(f"削除完了: {deleted_count}個")

    except Exception as e:
        db.session.rollback()  # ✅ ロールバック追加
        flash('削除中にエラーが発生しました。', 'error')
        print(f"一括削除エラー: {e}")

    return redirect(url_for('index'))


@app.route("/edit/<int:id>", methods=["GET", "POST"])
def edit(id):
    """TODOアイテムを編集"""
    task = Todo.query.get_or_404(id)

    if request.method == "POST":
        task.content = request.form["content"]

        try:
            db.session.commit()
            flash('タスクを更新しました。', 'success')  # ✅ フラッシュメッセージ追加
            return redirect(url_for('index'))
        except Exception as e:
            db.session.rollback()  # ✅ ロールバック追加
            flash('更新中にエラーが発生しました。', 'error')
            print(f"更新エラー: {e}")
            return redirect(url_for('edit', id=id))
    else:
        return render_template("edit.html", task=task)


if __name__ == "__main__":
    app.run(debug=True)